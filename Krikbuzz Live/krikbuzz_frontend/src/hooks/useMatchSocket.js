import { useEffect, useRef, useState } from "react";
import { websocketUrl } from "../websocket/matchSocket";

export default function useMatchSocket(matchId, since = 0, enabled = true, onMessage) {
  const callback = useRef(onMessage);
  const [status, setStatus] = useState("connecting");
  useEffect(() => { callback.current = onMessage; }, [onMessage]);
  useEffect(() => {
    if (!enabled) return;
    let active = true, timer, socket;
    const connect = () => {
      if (!active) return;
      socket = new WebSocket(websocketUrl(matchId, since));
      socket.onopen = () => active && setStatus("connected");
      socket.onmessage = event => { try { callback.current?.(JSON.parse(event.data)); } catch {} };
      socket.onerror = () => active && setStatus("offline");
      socket.onclose = () => { if (active) { setStatus("reconnecting"); timer = setTimeout(connect, 1800); } };
    };
    connect();
    return () => { active = false; clearTimeout(timer); socket?.close(); };
  }, [matchId, since, enabled]);
  return status;
}
