import { api } from "./api";

export const getMatches = () => api("/api/matches");
export const getMatchBalls = (matchId, since = 0) =>
  api(`/api/matches/${encodeURIComponent(matchId)}/balls?since=${since}`);
export const getLeaderboard = (matchId) =>
  api(`/api/matches/${encodeURIComponent(matchId)}/leaderboard`);
export const updateMatch = (matchId, settings) =>
  api(`/api/matches/${encodeURIComponent(matchId)}`, { method: "PUT", body: JSON.stringify(settings) });
