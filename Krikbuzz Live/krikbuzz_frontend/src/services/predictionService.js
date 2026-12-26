import { api } from "./api";

export function createPrediction(matchId, payload) {
  return api(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}
