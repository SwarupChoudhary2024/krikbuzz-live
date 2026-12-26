import { api } from "./api";

export function askMatchQuestion(matchId, question) {
  return api(`/api/matches/${encodeURIComponent(matchId)}/ask`, {
    method: "POST",
    body: JSON.stringify({ question })
  });
}
