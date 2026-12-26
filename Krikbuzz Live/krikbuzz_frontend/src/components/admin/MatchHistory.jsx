import { useEffect, useState } from "react";
import { api } from "../../services/api";

const label = b => b.wicket ? "W" : !b.legal ? (b.extra === "NB" && b.runs > 1 ? `NB+${b.runs - 1}` : b.extra || "Ex") : String(b.runs);

export default function MatchHistory() {
  const [matches, setMatches] = useState([]);
  const [game, setGame] = useState(null);
  const [balls, setBalls] = useState([]);
  const [error, setError] = useState("");
  const load = () => api("/api/matches/demo/history").then(setMatches).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const open = g => {
    setGame(g); setBalls([]); setError("");
    api(`/api/matches/demo/history/${g}`).then(setBalls).catch(e => setError(e.message));
  };

  const lastMatch = matches.find(m => m.finished);
  const teamOf = number => matches.find(m => m.game === game)?.innings.find(i => i.innings === number)?.team || `Innings ${number}`;
  const overs = {};
  balls.forEach(b => (overs[`${b.innings}-${b.over_no}`] ||= []).push(b));

  return (
    <div className="panel" style={{ marginTop: 18 }}>
      <div className="panel-heading"><h2>Match history</h2><button type="button" className="secondary-button" onClick={load}>Refresh</button></div>
      {error && <div className="alert error-alert" role="alert">{error}</div>}
      {lastMatch && <p style={{ marginTop: 12 }}><strong>Last match winner:</strong> {lastMatch.result}</p>}
      {matches.map(m => (
        <button type="button" key={m.game} className="secondary-button" style={{ margin: "10px 0 0", width: "100%", display: "block", textAlign: "left", lineHeight: 1.7 }} onClick={() => open(m.game)}>
          <strong>Match {m.game}: {m.result}</strong><br />
          {m.innings.map(i => `${i.team} ${i.runs}/${i.wickets} (${Math.floor(i.balls / 6)}.${i.balls % 6})`).join(" | ")}
          {m.toss && <><br />{m.toss}</>}
        </button>
      ))}
      {game && <h2 style={{ marginTop: 18 }}>Match {game}: over by over</h2>}
      {Object.entries(overs).map(([key, list]) => (
        <details key={key} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
          <summary>{teamOf(list[0].innings)}, Over {list[0].over_no}: {list.reduce((t, b) => t + b.runs, 0)} runs [{list.map(label).join(" ")}]</summary>
          {list.map(b => <p key={b.seq} className="ball-commentary">{label(b)} : {b.commentary}</p>)}
        </details>
      ))}
    </div>
  );
}
