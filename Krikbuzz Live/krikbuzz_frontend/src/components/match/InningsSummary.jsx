import { useEffect, useState } from "react";
import { useMatch } from "../../context/useMatch";
import { api } from "../../services/api";

export default function InningsSummary() {
  const { match } = useMatch();
  const [data, setData] = useState(null);
  useEffect(() => {
    api("/api/matches/demo/summary").then(setData).catch(() => {});
  }, [match.game, match.innings]);
  if (!data?.highlights?.length) return null;
  return (
    <section className="panel" style={{ marginTop: 18 }} aria-label="Last innings summary">
      <span className="section-kicker">LAST INNINGS</span>
      <h2>{data.title}</h2>
      {data.lastMatch && <p><strong>Last match winner:</strong> {data.lastMatch}</p>}
      {data.text && <p>{data.text}</p>}
      <ul>{data.highlights.map(h => <li key={h}>{h}</li>)}</ul>
    </section>
  );
}
