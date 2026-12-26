import { Clock3 } from "lucide-react";
import { useMatch } from "../../context/useMatch";

export default function MatchHeading() {
  const { match } = useMatch();
  return (
    <section className="match-heading">
      <div>
        <div className="eyebrow">
          <span className="live-dot" /> MATCH CENTRE <span className="slash">/</span> DEMO MATCH
        </div>
        <h1>{match.team1} <span className="versus">vs</span> {match.team2}</h1>
        <p>{match.name || "Demo match"} · {match.maxOvers} overs · Match ID: demo</p>
      </div>
      <div className="match-status">
        <span className="live-pill"><span className="live-dot" /> LIVE</span>
        <span className="muted"><Clock3 size={14} /> Auto-updating match</span>
      </div>
    </section>
  );
}
