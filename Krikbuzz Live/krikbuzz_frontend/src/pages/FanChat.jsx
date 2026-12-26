import { useEffect, useState } from "react";
import FanChatView from "../components/chat/FanChatView";
import { useMatch } from "../context/useMatch";
import { getChatHistory, getChatMatches } from "../services/chatService";

export default function FanChatPage() {
  const { match, chat, chatText, setChatText, sendChat, chatEndRef } = useMatch();
  const [rooms, setRooms] = useState([]);
  const [selected, setSelected] = useState(null); // null = the current match
  const [past, setPast] = useState([]);

  useEffect(() => {
    getChatMatches("demo").then(setRooms).catch(() => {});
  }, [match.game]);

  useEffect(() => {
    setPast([]);
    if (selected === null) return undefined;
    let active = true; // ignore a slow reply for a match no longer selected
    getChatHistory("demo", selected)
      .then(data => active && setPast(data.messages || []))
      .catch(() => {});
    return () => { active = false; };
  }, [selected]);

  return (
    <FanChatView
      chat={selected === null ? chat.filter(m => m.game === match.game) : past}
      rooms={rooms.filter(room => room.game !== match.game)}
      selected={selected}
      onSelect={setSelected}
      text={chatText}
      setText={setChatText}
      onSend={sendChat}
      endRef={chatEndRef}
    />
  );
}
