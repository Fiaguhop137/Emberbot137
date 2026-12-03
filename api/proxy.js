export const config = { runtime: "edge" };

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
};

export default async function handler(req) {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const url = new URL(req.url);
  url.hostname = "discord.com";
  url.protocol = "https:";
  url.port = "";

  const headers = new Headers(req.headers);
  headers.set("Host", "discord.com");
  headers.delete("Origin");
  headers.delete("Referer");

  const discordRes = await fetch(url.toString(), {
    method: req.method,
    headers,
    body: req.body,
    redirect: "manual",
  });

  const resHeaders = new Headers(discordRes.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    resHeaders.set(key, value);
  }

  return new Response(discordRes.body, {
    status: discordRes.status,
    statusText: discordRes.statusText,
    headers: resHeaders,
  });
}
