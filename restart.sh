#!/bin/bash
set -e
cd /home/firebot/git/Emberbot137
python3 encrypt.py
git sync

PYTHON="/usr/bin/python3"
LISTENER_SCRIPT="/home/firebot/git/Emberbot137/firebase_listener.py"
LISTENER_LOG="/home/firebot/git/Emberbot137/firebase_listener.log"

if /usr/bin/pgrep -f "[p]ython3 $LISTENER_SCRIPT" >/dev/null 2>&1; then
    /usr/bin/pkill -TERM -f "[p]ython3 $LISTENER_SCRIPT"
    while /usr/bin/pgrep -f "[p]ython3 $LISTENER_SCRIPT" >/dev/null 2>&1; do
        /usr/bin/sleep 0.1
    done
fi

/usr/bin/nohup "$PYTHON" "$LISTENER_SCRIPT" >> "$LISTENER_LOG" 2>&1 </dev/null &
