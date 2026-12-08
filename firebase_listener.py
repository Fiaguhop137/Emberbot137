import logging
import os
import time
from pathlib import Path

import requests
from dotenv import load_dotenv


load_dotenv(Path(__file__).with_name(".env"))

FIREBASE_DATABASE_URL = os.environ["FIREBASE_DATABASE_URL"].rstrip("/")
DISCORD_TOKEN = os.environ["DISCORD_TOKEN_0"]
QUEUE_PATH = "/discord/requests"
POLL_SECONDS = 2

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(message)s",
)
logger = logging.getLogger(__name__)


def send_to_discord(session: requests.Session, request: dict[str, str]) -> bool:
    channel_id = request.get("channel_id", "")
    content = request.get("content", "")
    if not channel_id.isdigit() or not content or len(content) > 2000:
        logger.error("Leaving invalid Firebase request in the queue: %s", request)
        return False

    response = session.post(
        f"https://discord.com/api/v10/channels/{channel_id}/messages",
        headers={"Authorization": f"Bot {DISCORD_TOKEN}"},
        json={"content": content},
        timeout=30,
    )
    if response.status_code == 429:
        retry_after = response.json().get("retry_after", 1)
        logger.warning("Discord rate limit; retrying in %.2f seconds", retry_after)
        time.sleep(float(retry_after))
        return send_to_discord(session, request)
    if not response.ok:
        logger.error("Discord rejected queued message (%s): %s", response.status_code, response.text)
        return False
    return True


def fetch_requests(session: requests.Session) -> dict[str, dict[str, str]]:
    response = session.get(f"{FIREBASE_DATABASE_URL}{QUEUE_PATH}.json", timeout=30)
    response.raise_for_status()
    data = response.json()
    return data if isinstance(data, dict) else {}


def delete_request(session: requests.Session, request_id: str) -> None:
    response = session.delete(
        f"{FIREBASE_DATABASE_URL}{QUEUE_PATH}/{request_id}.json",
        timeout=30,
    )
    response.raise_for_status()


def run() -> None:
    session = requests.Session()
    logger.info("Firebase Discord listener started")
    while True:
        try:
            for request_id, request in fetch_requests(session).items():
                if send_to_discord(session, request):
                    delete_request(session, request_id)
                    logger.info("Delivered and deleted Firebase request %s", request_id)
        except requests.RequestException as error:
            logger.error("Listener network error: %s", error)
        except Exception:
            logger.exception("Unexpected listener error")
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    run()
