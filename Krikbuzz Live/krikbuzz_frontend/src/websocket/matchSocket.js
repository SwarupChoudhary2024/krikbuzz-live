
const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

export function websocketUrl(matchId, since = 0) {
  const configured = import.meta.env.VITE_WS_URL;

  if (configured) {
    return `${configured.replace(/\/$/, "")}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
  }

  const url = new URL(API_BASE);
  const protocol = url.protocol === "https:" ? "wss:" : "ws:";

  return `${protocol}//${url.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
}
