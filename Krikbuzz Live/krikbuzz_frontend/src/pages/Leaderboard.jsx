import LeaderboardView from "../components/leaderboard/LeaderboardView";
import { useMatch } from "../context/useMatch";
import { useEffect } from "react";

export default function LeaderboardPage() {
  const { match, leaderboard, refreshLeaderboard } = useMatch();
  // reload whenever an over finishes or the innings changes
  const oversDone = Math.floor((match.legalBalls || 0) / 6);
  useEffect(() => { refreshLeaderboard(); }, [refreshLeaderboard, oversDone, match.innings]);
  return <LeaderboardView rows={leaderboard} onRefresh={refreshLeaderboard} />;
}
