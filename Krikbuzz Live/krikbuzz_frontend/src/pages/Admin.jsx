import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import MatchHistory from "../components/admin/MatchHistory";
import TeamFlag from "../components/common/TeamFlag";
import { useAuth } from "../context/AuthContext";
import { useMatch } from "../context/useMatch";
import { updateMatch } from "../services/matchService";
import { FLAGS } from "../utils/flags";

const toForm = match => ({
  name: match.name, overs: match.maxOvers,
  team1: match.team1, team1Code: match.team1Code, team1Flag: match.team1Flag,
  team2: match.team2, team2Code: match.team2Code, team2Flag: match.team2Flag,
  tossWinner: match.tossWinner ?? 0, tossDecision: match.tossDecision || "bat",
  team1Players: (match.team1Players || []).join("\n"), team2Players: (match.team2Players || []).join("\n"),
  team1Captain: match.team1Captain || "", team2Captain: match.team2Captain || ""
});

const names = text => text.split("\n").map(name => name.trim()).filter(Boolean);

// a captain who is no longer in the player list is cleared
const captainOf = (captain, players) => (players.length && !players.includes(captain) ? "" : captain.trim());

export default function AdminPage() {
  const { user } = useAuth();
  const { match, setMatch, loading } = useMatch();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ error: false, text: "" });

  // fill the form once, so live score updates don't overwrite what is being typed
  useEffect(() => { if (!form && match.name) setForm(toForm(match)); }, [form, match]);

  // the server also checks the role; this only hides the page
  if (user?.role !== "admin") return <Navigate to="/live" replace />;
  if (!form) return <p className="loading-state" role="status">{loading ? "Loading match settings..." : "Match settings are unavailable."}</p>;

  const change = (key, value) => setForm(previous => ({ ...previous, [key]: value }));
  const restarts = ["team1", "team1Code", "team2", "team2Code"].some(key => form[key] !== match[key])
    || Number(form.overs) !== match.maxOvers
    || [1, 2].some(n => names(form[`team${n}Players`]).join() !== (match[`team${n}Players`] || []).join())
    || Number(form.tossWinner) !== (match.tossWinner ?? 0)
    || (Number(form.tossWinner) !== 0 && form.tossDecision !== match.tossDecision);

  const save = async event => {
    event.preventDefault();
    if (restarts && !window.confirm("This ends the current match and starts a new one. Continue?")) return;
    setBusy(true);
    setMessage({ error: false, text: "" });
    try {
      const updated = await updateMatch("demo", { ...form, overs: Number(form.overs), tossWinner: Number(form.tossWinner),
        team1Players: names(form.team1Players), team2Players: names(form.team2Players),
        team1Captain: captainOf(form.team1Captain, names(form.team1Players)),
        team2Captain: captainOf(form.team2Captain, names(form.team2Players)) });
      setMatch(updated);
      setForm(toForm(updated));
      setMessage({ error: false, text: "Match updated." });
    } catch (err) {
      setMessage({ error: true, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const team = number => (
    <fieldset>
      <legend>Team {number}</legend>
      <label>Team name
        <input value={form[`team${number}`]} onChange={e => change(`team${number}`, e.target.value)} maxLength={30} required />
      </label>
      <label>Short name
        <input value={form[`team${number}Code`]} onChange={e => change(`team${number}Code`, e.target.value.toUpperCase())} minLength={2} maxLength={4} required />
      </label>
      <label>Player names (11, one per line, in batting order)
        <textarea rows={11} value={form[`team${number}Players`]} onChange={e => change(`team${number}Players`, e.target.value)}
          placeholder="Leave empty to use numbered players. The last 5 are the bowlers." />
      </label>
      <label>Captain
        {names(form[`team${number}Players`]).length ? (
          <select value={form[`team${number}Captain`]} onChange={e => change(`team${number}Captain`, e.target.value)}>
            <option value="">Choose captain</option>
            {[...new Set(names(form[`team${number}Players`]))].map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        ) : (
          <input value={form[`team${number}Captain`]} onChange={e => change(`team${number}Captain`, e.target.value)} maxLength={30} />
        )}
      </label>
      <label>Country flag
        <select value={form[`team${number}Flag`]} onChange={e => change(`team${number}Flag`, e.target.value)}>
          {FLAGS.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
      </label>
      <TeamFlag flag={form[`team${number}Flag`]} code={form[`team${number}Code`]} />
    </fieldset>
  );

  return (
    <section className="feature-page">
      <div className="feature-header">
        <span className="section-kicker">ADMIN</span>
        <h1>Match settings</h1>
        <p>Changing the teams, players, overs or toss starts a new match. Changing only the name or a flag does not.</p>
      </div>
      <form className="panel admin-form" onSubmit={save}>
        <label>Match name
          <input value={form.name} onChange={e => change("name", e.target.value)} maxLength={60} required />
        </label>
        <label>Overs per innings
          <input type="number" min={1} max={50} step={1} value={form.overs} onChange={e => change("overs", e.target.value)} required />
        </label>
        <div className="admin-teams">{team(1)}{team(2)}</div>
        <label>Toss won by
          <select value={form.tossWinner} onChange={e => change("tossWinner", e.target.value)}>
            <option value={0}>No toss ({form.team1} bats first)</option>
            <option value={1}>{form.team1}</option>
            <option value={2}>{form.team2}</option>
          </select>
        </label>
        {Number(form.tossWinner) !== 0 && (
          <label>Toss winner chose to
            <select value={form.tossDecision} onChange={e => change("tossDecision", e.target.value)}>
              <option value="bat">Bat</option>
              <option value="bowl">Bowl</option>
            </select>
          </label>
        )}
        {message.text && <div className={`alert ${message.error ? "error-alert" : "success-alert"}`} role={message.error ? "alert" : "status"}>{message.text}</div>}
        <button className="primary-button full-button" disabled={busy}>{busy ? "Saving..." : "Save match"}</button>
      </form>
      <MatchHistory />
    </section>
  );
}
