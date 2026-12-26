import { api } from "./api";

export function createChatMessage(matchId, text) {
  return api(`/api/matches/${encodeURIComponent(matchId)}/chat`, {
    method: "POST",
    body: JSON.stringify({ text })
  });
}

export function getChatHistory(matchId, game) {
  const query = game === undefined ? "" : `?game=${game}`;
  return api(`/api/matches/${encodeURIComponent(matchId)}/chat${query}`);
}

export const getChatMatches = (matchId) => api(`/api/matches/${encodeURIComponent(matchId)}/chat/matches`);