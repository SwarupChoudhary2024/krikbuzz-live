// import TeamFlag from "../common/TeamFlag";
// import { Activity, ArrowUpRight, Award, BarChart3, Bot, Radio, Sparkles, Zap, CircleDot } from "lucide-react";

// export default function LiveView({ match = {}, balls = [], loading, onAsk, onPredict }) {
//   const recent = balls.filter((ball) => !(ball.game < match.startGame)).slice(-6);

//   // Group deliveries by over, latest over first
//   const overGroups = Object.values(
//     balls.filter((ball) => !(ball.game < match.startGame)).reduce((groups, ball, index) => {
//       const over = ball.over ?? 1;
//       const key = `${ball.game}-${ball.innings}-${over}`;
//       if (!groups[key]) groups[key] = { key, over, innings: ball.innings, last: 0, deliveries: [] };
//       groups[key].last = ball.seq;
//       groups[key].deliveries.push({ ...ball, displayBall: ball.ball ?? index + 1 });
//       return groups;
//     }, {})
//   )
//     .map((group) => ({
//       ...group,
//       runs: group.deliveries.reduce((total, b) => total + Number(b.runs || 0), 0),
//       wickets: group.deliveries.filter((b) => b.wicket).length
//     }))
//     .sort((a, b) => b.last - a.last);

//   const formatOvers = (legalBalls = 0) => `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
//   const currentOvers = match.overs ?? formatOvers(match.legalBalls || 0);

//   // the batting team is always shown on the left
//   const team = (n) => ({
//     name: match[`team${n}`], code: match[`team${n}Code`],
//     flag: match[`team${n}Flag`], captain: match[`team${n}Captain`]
//   });
//   const battingNo = (match.innings === 2) === (match.firstBatting === 2) ? 1 : 2;
//   const batting = team(battingNo), bowling = team(3 - battingNo);

//   return (
//     <>
//       {/* MAIN SCOREBOARD */}
//       <section className="score-card">
//         <div className="score-card-top">
//           <div>
//             <span className="eyebrow">KRiKBUZZ LIVE / CURRENT INNINGS</span>
//             <span className="innings-label">Innings {match.innings || 1} · {batting.name} batting{match.target ? ` · target ${match.target}` : ""}</span>
//           </div>
//           <span className="live-pill"><span className="live-dot" /> LIVE</span>
//         </div>

//         <div className="score-teams">
//           <div className="team-block">
//             <TeamFlag flag={batting.flag} code={batting.code} />
//             <div><h2>{batting.code}</h2><p>{batting.name}</p>{batting.captain && <p>Captain: {batting.captain}</p>}</div>
//           </div>
//           <div className="score-main">
//             <div className="score-numbers">
//               {match.runs ?? 0}<span>/</span>{match.wickets ?? 0}
//             </div>
//             <div className="score-over">{currentOvers} Overs</div>
//           </div>
//           <div className="team-block team-right">
//             <div><h2>{bowling.code}</h2><p>{bowling.name}</p>{bowling.captain && <p>Captain: {bowling.captain}</p>}</div>
//             <TeamFlag flag={bowling.flag} code={bowling.code} />
//           </div>
//         </div>

//         {match.freeHit && <p className="free-hit">FREE HIT: next ball</p>}

//         {match.batter && match.bowler && (
//           <div className="crease-row">
//             <div>
//               <span>BATTING</span>
//               <strong>{match.batter.name}</strong>
//               <small>{match.batter.runs} runs ({match.batter.balls} balls)</small>
//             </div>
//             <div>
//               <span>BOWLING</span>
//               <strong>{match.bowler.name}</strong>
//               <small>{match.bowler.wickets}/{match.bowler.runs} ({match.bowler.overs} overs)</small>
//             </div>
//           </div>
//         )}

//         {match.toss && <p className="tiny-note" style={{ textAlign: "center", margin: "0 0 12px" }}>{match.toss}</p>}

//         <div className="score-divider" />

//         <div className="score-stats">
//           <div><span>RUN RATE</span><strong>{Number(match.runRate || 0).toFixed(2)}</strong></div>
//           <div><span>OVERS</span><strong>{currentOvers}<small> / {match.maxOvers}</small></strong></div>
//           <div><span>WICKETS</span><strong>{match.wickets ?? 0}<small> / 10</small></strong></div>
//           <div><span>INNINGS</span><strong>{match.innings || 1}<small> / 2</small></strong></div>
//         </div>

//         <div className="score-card-bottom">
//           <span><Activity size={15} /> Live ball-by-ball updates</span>
//           <span className="sync-label"><span className="live-dot" /> Updating automatically</span>
//         </div>
//       </section>

//       {/* MAIN CONTENT */}
//       <div className="content-grid">
//         <section className="panel commentary-panel">
//           <div className="panel-heading">
//             <div>
//               <span className="section-kicker">MATCH COMMENTARY</span>
//               <h2>Ball-by-ball</h2>
//             </div>
//             <span className="live-text"><span className="live-dot" /> LIVE FEED</span>
//           </div>

//           {/* RECENT SIX BALLS */}
//           <div className="recent-section">
//             <div className="recent-heading">
//               <span>RECENT DELIVERIES</span>
//               <span>LAST 6 BALLS</span>
//             </div>
//             <div className="recent-strip">
//               {recent.length > 0 ? (
//                 recent.map((ball, index) => <BallChip key={ball.seq ?? index} ball={ball} />)
//               ) : (
//                 <span className="empty-inline">Waiting for deliveries...</span>
//               )}
//             </div>
//           </div>

//           {loading && <div className="loading-state">Loading match deliveries...</div>}

//           {!loading && overGroups.length === 0 && (
//             <div className="empty-state">
//               <Radio size={26} />
//               <strong>Waiting for the first ball</strong>
//               <span>Ball-wise scores will appear here automatically.</span>
//             </div>
//           )}

//           {/* OVER-WISE SCORE */}
//           <div className="overs-section">
//             <div className="overs-heading">
//               <div>
//                 <span className="section-kicker">DELIVERY BREAKDOWN</span>
//                 <h3>Over-by-over runs</h3>
//               </div>
//               <span className="over-count">{overGroups.length} Overs</span>
//             </div>

//             <div className="over-cards" style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
//               {overGroups.map((group) => (
//                 <div className="over-card" key={group.key}>
//                   <div className="over-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
//                     <div className="over-title">
//                       <span className="over-icon"><CircleDot size={15} /></span>
//                       <div>
//                         <strong>Inn {group.innings} · Over {group.over}</strong>
//                         <small>{group.deliveries.length} deliveries</small>
//                       </div>
//                     </div>
//                     <div className="over-summary">
//                       <strong>{group.runs}</strong>
//                       <span>RUNS</span>
//                       {group.wickets > 0 && <span className="over-wickets">{group.wickets} W</span>}
//                     </div>
//                   </div>

//                   <div className="over-balls" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
//                     {group.deliveries.map((ball, index) => (
//                       <div className="over-ball-item" key={ball.seq ?? index} style={{ display: "grid", justifyItems: "center", gap: 4 }}>
//                         <BallChip ball={ball} />
//                         <span className="ball-number">{group.over - 1}.{ball.displayBall}</span>
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               ))}
//             </div>
//           </div>

//           {/* COMMENTARY, GROUPED BY OVER */}
//           <div className="commentary-list-section">
//             <div className="overs-heading">
//               <div>
//                 <span className="section-kicker">PLAY-BY-PLAY</span>
//                 <h3>Match commentary</h3>
//               </div>
//             </div>

//             <div className="ball-list" aria-live="polite">
//               {overGroups.map((group) => (
//                 <div key={group.key}>
//                   <div className="over-card-header" style={{ display: "flex", justifyContent: "space-between" }}>
//                     <strong>Inn {group.innings} · Over {group.over}</strong>
//                     <span>{group.runs} runs, {group.wickets} wkt</span>
//                   </div>

//                   {[...group.deliveries].reverse().map((ball, index) => (
//                     <div className="ball-row" key={ball.seq ?? index} style={{ display: "flex", alignItems: "center", gap: 14 }}>
//                       <div className="ball-over">{group.over - 1}.{ball.displayBall}</div>
//                       <BallChip ball={ball} />
//                       <div className="ball-commentary" style={{ flex: 1, fontWeight: ball.wicket ? 700 : undefined }}>
//                         {ball.bowler && <small className="ball-players">{ball.bowler} to {ball.batter}</small>}
//                         {ball.commentary || (ball.wicket ? "Wicket!" : `${ball.runs} run(s) scored`)}
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               ))}
//             </div>
//           </div>
//         </section>

//         {/* RIGHT SIDEBAR */}
//         <aside className="side-column">
//           <section className="panel quick-panel">
//             <div className="panel-heading">
//               <div>
//                 <span className="section-kicker">YOUR NEXT MOVE</span>
//                 <h2>Make it count</h2>
//               </div>
//               <Zap size={19} className="gold-icon" />
//             </div>
//             <p>Predict the runs in the next over and climb the fan leaderboard.</p>
//             <button className="primary-button full-button" onClick={onPredict}>
//               Make a prediction <ArrowUpRight size={16} />
//             </button>
//             <div className="points-note"><Award size={15} /> Score up to 10 points per over</div>
//           </section>

//           <section className="ask-promo">
//             <div className="ask-promo-icon"><Bot size={21} /></div>
//             <span className="section-kicker">AI MATCH ASSISTANT</span>
//             <h3>Curious about the game?</h3>
//             <p>Ask questions about scores, players and match stats.</p>
//             <button onClick={onAsk}>Ask the match <ArrowUpRight size={15} /></button>
//             <Sparkles className="promo-sparkle" size={48} />
//           </section>

//           <section className="panel match-info">
//             <div className="panel-heading">
//               <h2>Match details</h2>
//               <BarChart3 size={17} />
//             </div>
//             <div className="info-row"><span>Format</span><strong>{match.maxOvers} overs a side</strong></div>
//             <div className="info-row"><span>Match name</span><strong>{match.name}</strong></div>
//             <div className="info-row"><span>Match ID</span><strong className="mono">demo</strong></div>
//             <div className="info-row"><span>Data stream</span><strong className="green-text">Simulator</strong></div>
//           </section>
//         </aside>
//       </div>
//     </>
//   );
// }

// // "WD" for a wide, "NB" for a no ball, "NB+4" when the batter also scored 4
// function ballLabel(ball, runs) {
//   if (ball.extra === "NB" && runs > 1) return `NB+${runs - 1}`;
//   return ball.extra || (ball.legal === false ? `${runs} +` : runs);
// }

// // BALL RESULT COMPONENT
// function BallChip({ ball }) {
//   const runs = Number(ball.runs || 0);
//   let cls = ball.wicket ? "wicket" : runs === 4 ? "four" : runs === 6 ? "six" : runs === 0 ? "dot" : "normal";
//   if (ball.legal === false && !ball.wicket) cls += " extra";

//   return (
//     <span className={`ball-chip ${cls}`}>
//       {ball.wicket ? "W" : ballLabel(ball, runs)}
//     </span>
//   );
// }




import TeamFlag from "../common/TeamFlag";
import { Activity, ArrowUpRight, Award, BarChart3, Bot, Radio, Sparkles, Zap, CircleDot } from "lucide-react";

export default function LiveView({ match = {}, balls = [], loading, onAsk, onPredict }) {
  const recent = balls.filter((ball) => !(ball.game < match.startGame)).slice(-6);

  // Group deliveries by over, latest over first
  const overGroups = Object.values(
    balls.filter((ball) => !(ball.game < match.startGame)).reduce((groups, ball, index) => {
      const over = ball.over ?? 1;
      const key = `${ball.game}-${ball.innings}-${over}`;
      if (!groups[key]) groups[key] = { key, over, innings: ball.innings, last: 0, deliveries: [] };
      groups[key].last = ball.seq;
      groups[key].deliveries.push({ ...ball, displayBall: ball.ball ?? index + 1 });
      return groups;
    }, {})
  )
    .map((group) => ({
      ...group,
      runs: group.deliveries.reduce((total, b) => total + Number(b.runs || 0), 0),
      wickets: group.deliveries.filter((b) => b.wicket).length
    }))
    .sort((a, b) => b.last - a.last);

  const formatOvers = (legalBalls = 0) => `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
  const currentOvers = match.overs ?? formatOvers(match.legalBalls || 0);

  // the batting team is always shown on the left
  const team = (n) => ({
    name: match[`team${n}`], code: match[`team${n}Code`],
    flag: match[`team${n}Flag`], captain: match[`team${n}Captain`]
  });
  const battingNo = (match.innings === 2) === (match.firstBatting === 2) ? 1 : 2;
  const batting = team(battingNo), bowling = team(3 - battingNo);

  return (
    <>
      {/* MAIN SCOREBOARD */}
      <section className="score-card">
        <div className="score-card-top">
          <div>
            <span className="eyebrow">KRiKBUZZ LIVE / CURRENT INNINGS</span>
            <span className="innings-label">Innings {match.innings || 1} · {batting.name} batting{match.target ? ` · target ${match.target}` : ""}</span>
          </div>
          <span className="live-pill"><span className="live-dot" /> LIVE</span>
        </div>

        <div className="score-teams">
          <div className="team-block">
            <TeamFlag flag={batting.flag} code={batting.code} />
            <div><h2>{batting.code}</h2><p>{batting.name}</p>{batting.captain && <p>Captain: {batting.captain}</p>}</div>
          </div>
          <div className="score-main">
            <div className="score-numbers">
              {match.runs ?? 0}<span>/</span>{match.wickets ?? 0}
            </div>
            <div className="score-over">{currentOvers} Overs</div>
          </div>
          <div className="team-block team-right">
            <div><h2>{bowling.code}</h2><p>{bowling.name}</p>{bowling.captain && <p>Captain: {bowling.captain}</p>}</div>
            <TeamFlag flag={bowling.flag} code={bowling.code} />
          </div>
        </div>

        {match.freeHit && <p className="free-hit">FREE HIT: next ball</p>}

        {match.batter && match.bowler && (
          <div className="crease-row">
            <div>
              <span>BATTING</span>
              <strong>{match.batter.name}</strong>
              <small>{match.batter.runs} runs ({match.batter.balls} balls)</small>
            </div>
            <div>
              <span>BOWLING</span>
              <strong>{match.bowler.name}</strong>
              <small>{match.bowler.wickets}/{match.bowler.runs} ({match.bowler.overs} overs)</small>
            </div>
          </div>
        )}

        {match.toss && <p className="tiny-note" style={{ textAlign: "center", margin: "0 0 12px" }}>{match.toss}</p>}

        <div className="score-divider" />

        <div className="score-stats">
          <div><span>RUN RATE</span><strong>{Number(match.runRate || 0).toFixed(2)}</strong></div>
          <div><span>OVERS</span><strong>{currentOvers}<small> / {match.maxOvers}</small></strong></div>
          <div><span>WICKETS</span><strong>{match.wickets ?? 0}<small> / 10</small></strong></div>
          <div><span>INNINGS</span><strong>{match.innings || 1}<small> / 2</small></strong></div>
        </div>

        <div className="score-card-bottom">
          <span><Activity size={15} /> Live ball-by-ball updates</span>
          <span className="sync-label"><span className="live-dot" /> Updating automatically</span>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <div className="content-grid">
        <section className="panel commentary-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">MATCH COMMENTARY</span>
              <h2>Ball-by-ball</h2>
            </div>
            <span className="live-text"><span className="live-dot" /> LIVE FEED</span>
          </div>

          {/* RECENT SIX BALLS */}
          <div className="recent-section">
            <div className="recent-heading">
              <span>RECENT DELIVERIES</span>
              <span>LAST 6 BALLS</span>
            </div>
            <div className="recent-strip">
              {recent.length > 0 ? (
                recent.map((ball, index) => <BallChip key={ball.seq ?? index} ball={ball} />)
              ) : (
                <span className="empty-inline">Waiting for deliveries...</span>
              )}
            </div>
          </div>

          {loading && <div className="loading-state">Loading match deliveries...</div>}

          {!loading && overGroups.length === 0 && (
            <div className="empty-state">
              <Radio size={26} />
              <strong>Waiting for the first ball</strong>
              <span>Ball-wise scores will appear here automatically.</span>
            </div>
          )}

          {/* OVER-WISE SCORE */}
          <div className="overs-section">
            <div className="overs-heading">
              <div>
                <span className="section-kicker">DELIVERY BREAKDOWN</span>
                <h3>Over-by-over runs</h3>
              </div>
              <span className="over-count">{overGroups.length} Overs</span>
            </div>

            <div className="over-cards" style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
              {overGroups.map((group) => (
                <div className="over-card" key={group.key}>
                  <div className="over-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div className="over-title">
                      <span className="over-icon"><CircleDot size={15} /></span>
                      <div>
                        <strong>Inn {group.innings} · Over {group.over}</strong>
                        <small>{group.deliveries.length} deliveries</small>
                      </div>
                    </div>
                    <div className="over-summary">
                      <strong>{group.runs}</strong>
                      <span>RUNS</span>
                      {group.wickets > 0 && <span className="over-wickets">{group.wickets} W</span>}
                    </div>
                  </div>

                  <div className="over-balls" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    {group.deliveries.map((ball, index) => (
                      <div className="over-ball-item" key={ball.seq ?? index} style={{ display: "grid", justifyItems: "center", gap: 4 }}>
                        <BallChip ball={ball} />
                        <span className="ball-number">{group.over - 1}.{ball.displayBall}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* COMMENTARY, GROUPED BY OVER */}
          <div className="commentary-list-section">
            <div className="overs-heading">
              <div>
                <span className="section-kicker">PLAY-BY-PLAY</span>
                <h3>Match commentary</h3>
              </div>
            </div>

            <div className="ball-list" aria-live="polite">
              {overGroups.map((group) => (
                <div key={group.key}>
                  <div className="over-card-header" style={{ display: "flex", justifyContent: "space-between" }}>
                    <strong>Inn {group.innings} · Over {group.over}</strong>
                    <span>{group.runs} runs, {group.wickets} wkt</span>
                  </div>

                  {[...group.deliveries].reverse().map((ball, index) => (
                    <div className="ball-row" key={ball.seq ?? index} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div className="ball-over">{group.over - 1}.{ball.displayBall}</div>
                      <BallChip ball={ball} />
                      <div className="ball-commentary" style={{ flex: 1, fontWeight: ball.wicket ? 700 : undefined }}>
                        {ball.bowler && <small className="ball-players">{ball.bowler} to {ball.batter}</small>}
                        {ball.commentary || (ball.wicket ? "Wicket!" : `${ball.runs} run(s) scored`)}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT SIDEBAR */}
        <aside className="side-column">
          <section className="panel quick-panel">
            <div className="panel-heading">
              <div>
                <span className="section-kicker">YOUR NEXT MOVE</span>
                <h2>Make it count</h2>
              </div>
              <Zap size={19} className="gold-icon" />
            </div>
            <p>Predict the runs in the next over and climb the fan leaderboard.</p>
            <button className="primary-button full-button" onClick={onPredict}>
              Make a prediction <ArrowUpRight size={16} />
            </button>
            <div className="points-note"><Award size={15} /> Score up to 10 points per over</div>
          </section>

          <section className="ask-promo">
            <div className="ask-promo-icon"><Bot size={21} /></div>
            <span className="section-kicker">AI MATCH ASSISTANT</span>
            <h3>Curious about the game?</h3>
            <p>Ask questions about scores, players and match stats.</p>
            <button onClick={onAsk}>Ask the match <ArrowUpRight size={15} /></button>
            <Sparkles className="promo-sparkle" size={48} />
          </section>

          <section className="panel match-info">
            <div className="panel-heading">
              <h2>Match details</h2>
              <BarChart3 size={17} />
            </div>
            <div className="info-row"><span>Format</span><strong>{match.maxOvers} overs a side</strong></div>
            <div className="info-row"><span>Match name</span><strong>{match.name}</strong></div>
            <div className="info-row"><span>Match ID</span><strong className="mono">demo</strong></div>
            <div className="info-row"><span>Data stream</span><strong className="green-text">Simulator</strong></div>
          </section>
        </aside>
      </div>
    </>
  );
}

// "WD" for a wide, "NB" for a no ball, "NB+4" when the batter also scored 4
function ballLabel(ball, runs) {
  if (ball.extra === "NB" && runs > 1) return `NB+${runs - 1}`;
  return ball.extra || (ball.legal === false ? `${runs} +` : runs);
}

// BALL RESULT COMPONENT
function BallChip({ ball }) {
  const runs = Number(ball.runs || 0);
  let cls = ball.wicket ? "wicket" : runs === 4 ? "four" : runs === 6 ? "six" : runs === 0 ? "dot" : "normal";
  if (ball.legal === false && !ball.wicket) cls += " extra";

  return (
    <span className={`ball-chip ${cls}`}>
      {ball.wicket ? "W" : ballLabel(ball, runs)}
    </span>
  );
}
