package com.krikbuzz.backend.simulator;

import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import com.krikbuzz.backend.service.AiService;
import com.krikbuzz.backend.service.Commentary;
import com.krikbuzz.backend.service.MatchSettings;
import com.krikbuzz.backend.websocket.MatchSocket;

@Component
public class BallSimulator {
    private final JdbcTemplate db;
    private final MatchSocket socket;
    private final Random random = new Random();
    private final Commentary commentary;

    BallSimulator(JdbcTemplate db, MatchSocket socket, AiService ai) {
        this.db = db;
        this.socket = socket;
        this.commentary = new Commentary(ai::complete);
        try {
            db.execute("create index balls_over on balls(game,innings,over_no)");
        } catch (org.springframework.dao.DataAccessException alreadyExists) {
            // created on an earlier start
        }
        try {
            db.execute("alter table balls add column extra varchar(2)"); // WD or NB
        } catch (org.springframework.dao.DataAccessException alreadyExists) {
            // added on an earlier start
        }
        // at most 4 requests a minute, leaving the rest of the quota for chat and "Ask the match"
        Executors.newSingleThreadScheduledExecutor(r -> { var t = new Thread(r, "commentary"); t.setDaemon(true); return t; })
            .scheduleWithFixedDelay(() -> {
                try { commentary.refill(); }
                catch (Exception e) { System.out.println("Commentary refill failed: " + e.getMessage()); }
            }, 5, 15, TimeUnit.SECONDS);
    }

    /** Current game, innings and score, always derived from stored balls. */
    public synchronized Map<String, Object> match() {
        var settings = db.queryForMap("select * from match_settings where id=1");
        int maxBalls = num(settings.get("overs")) * 6, startGame = num(settings.get("start_game"));
        var last = db.queryForList("select game,innings from balls order by seq desc limit 1");
        int game = last.isEmpty() ? 1 : num(last.get(0).get("game"));
        int innings = last.isEmpty() ? 1 : num(last.get(0).get("innings"));
        if (game < startGame) { // the admin started a new match and no ball has been bowled yet
            game = startGame;
            innings = 1;
        }
        var t = totals(game, innings);
        Integer target = innings == 2 ? num(totals(game, 1).get("runs")) + 1 : null;
        if (num(t.get("legalBalls")) >= maxBalls || num(t.get("wickets")) >= 10
                || (target != null && num(t.get("runs")) >= target)) {
            if (innings == 2) game++;
            innings = 3 - innings;
            t = totals(game, innings);
            target = innings == 2 ? num(totals(game, 1).get("runs")) + 1 : null;
        }
        int runs = num(t.get("runs")), legal = num(t.get("legalBalls"));

        var toss = db.queryForMap("select winner,decision from toss where id=1");
        int winner = num(toss.get("winner"));
        String decision = (String) toss.get("decision");
        // no toss means team 1 bats first
        int firstBatting = winner == 0 ? 1 : "bat".equals(decision) ? winner : 3 - winner;

        Map<String, Object> m = new HashMap<>();
        m.put("tossWinner", winner);
        m.put("tossDecision", decision);
        m.put("firstBatting", firstBatting);
        if (winner != 0) m.put("toss", settings.get("team" + winner) + " won the toss and chose to " + decision);
        m.put("id", "demo");
        m.put("name", settings.get("name"));
        for (int i = 1; i <= 2; i++) {
            m.put("team" + i, settings.get("team" + i));
            m.put("team" + i + "Code", settings.get("code" + i));
            m.put("team" + i + "Flag", settings.get("flag" + i));
            m.put("team" + i + "Players", db.queryForList("select name from players where team=? order by pos", String.class, i));
            var captain = db.queryForList("select name from captains where team=?", String.class, i);
            m.put("team" + i + "Captain", captain.isEmpty() ? "" : captain.get(0));
        }
        m.put("maxOvers", num(settings.get("overs")));
        m.put("startGame", startGame);
        m.put("status", "LIVE");
        m.put("game", game);
        m.put("innings", innings);
        m.put("runs", runs);
        if (target != null) m.put("target", target);
        m.put("nextOver", num(t.get("lastOver")) + 1);
        m.put("wickets", num(t.get("wickets")));
        m.put("legalBalls", legal);
        m.put("overs", legal / 6 + "." + legal % 6);
        m.put("runRate", legal == 0 ? 0 : Math.round(runs * 600.0 / legal) / 100.0);
        m.put("lastSeq", db.queryForObject("select coalesce(max(seq),0) from balls", Long.class));
        m.put("freeHit", freeHit(game, innings));
        m.put("batter", batterFigures(game, innings, batterName(m), runs));
        m.put("bowler", bowlerFigures(game, innings, bowlerName(m)));
        return m;
    }

    /** A no ball gives a free hit. A wide does not use it up. */
    private boolean freeHit(int game, int innings) {
        var last = db.queryForList("select extra from balls where game=? and innings=? "
            + "and (extra is null or extra<>'WD') order by seq desc limit 1", game, innings);
        return !last.isEmpty() && "NB".equals(last.get(0).get("extra"));
    }

    /** Who faces the next ball. Without saved names players are numbered. */
    private static String batterName(Map<String, Object> m) {
        int team = num(m.get("innings")) == 1 ? num(m.get("firstBatting")) : 3 - num(m.get("firstBatting"));
        var players = (List<?>) m.get("team" + team + "Players");
        int out = num(m.get("wickets"));
        return players.isEmpty() ? m.get("team" + team + "Code") + " Batter " + (out + 1) : (String) players.get(out);
    }

    /** Who bowls the next ball. The last five players in the list do the bowling. */
    private static String bowlerName(Map<String, Object> m) {
        int team = num(m.get("innings")) == 1 ? 3 - num(m.get("firstBatting")) : num(m.get("firstBatting"));
        var players = (List<?>) m.get("team" + team + "Players");
        int turn = num(m.get("legalBalls")) / 6 % 5;
        return players.isEmpty() ? m.get("team" + team + "Code") + " Bowler " + (turn + 1) : (String) players.get(6 + turn);
    }

    private Map<String, Object> batterFigures(int game, int innings, String name, int teamRuns) {
        var row = db.queryForMap("select coalesce(sum(case when legal then runs when extra='NB' then runs-1 else 0 end),0) runs,"
            + "coalesce(sum(case when legal or extra='NB' then 1 else 0 end),0) balls "
            + "from balls where game=? and innings=? and batter=?", game, innings, name);
        return Map.of("name", name, "runs", num(row.get("runs")), "balls", num(row.get("balls")));
    }

    private Map<String, Object> bowlerFigures(int game, int innings, String name) {
        var row = db.queryForMap("select coalesce(sum(runs),0) runs,coalesce(sum(wicket),0) wickets,coalesce(sum(legal),0) balls "
            + "from balls where game=? and innings=? and bowler=?", game, innings, name);
        int balls = num(row.get("balls"));
        return Map.of("name", name, "runs", num(row.get("runs")), "wickets", num(row.get("wickets")),
            "overs", balls / 6 + "." + balls % 6);
    }

    /** Saves the admin's changes. New teams or overs start a new match; a new name or flag does not. */
    public synchronized Map<String, Object> configure(MatchSettings s) {
        var now = match();
        boolean restart = !s.team1().equals(now.get("team1")) || !s.team2().equals(now.get("team2"))
            || !s.code1().equals(now.get("team1Code")) || !s.code2().equals(now.get("team2Code"))
            || s.overs() != num(now.get("maxOvers"))
            || !s.team1Players().equals(now.get("team1Players")) || !s.team2Players().equals(now.get("team2Players"))
            || s.tossWinner() != num(now.get("tossWinner")) || (s.tossWinner() != 0 && !s.tossDecision().equals(now.get("tossDecision")));
        int startGame = num(now.get("startGame"));
        if (restart) {
            // predictions for overs that will now never finish are dropped
            db.update("delete from predictions where game=? and innings=? and over_no>?",
                now.get("game"), now.get("innings"), num(now.get("legalBalls")) / 6);
            startGame = num(now.get("game")) + 1;
        }
        db.update("update match_settings set name=?,team1=?,code1=?,flag1=?,team2=?,code2=?,flag2=?,overs=?,start_game=? where id=1",
            s.name(), s.team1(), s.code1(), s.flag1(), s.team2(), s.code2(), s.flag2(), s.overs(), startGame);
        db.update("update toss set winner=?,decision=? where id=1", s.tossWinner(), s.tossDecision());
        db.update("delete from players");
        var rosters = List.of(s.team1Players(), s.team2Players());
        for (int team = 0; team < 2; team++)
            for (int pos = 0; pos < rosters.get(team).size(); pos++)
                db.update("insert into players values(?,?,?)", team + 1, pos + 1, rosters.get(team).get(pos));
        db.update("delete from captains");
        db.update("insert into captains values(1,?),(2,?)", s.team1Captain(), s.team2Captain());
        var updated = match();
        socket.broadcast(Map.of("type", "match", "match", updated));
        return updated;
    }

    private Map<String, Object> totals(int game, int innings) {
        return db.queryForMap("select coalesce(sum(runs),0) runs,coalesce(sum(wicket),0) wickets,"
            + "coalesce(sum(legal),0) legalBalls,coalesce(max(over_no),0) lastOver from balls where game=? and innings=?", game, innings);
    }

    private static int num(Object o) {
        return ((Number) o).intValue();
    }

    /** The match pauses while nobody is watching, so the database doesn't fill up. */
    @Scheduled(fixedRate = 2500)
    public void tick() {
        if (socket.watched()) bowl();
    }

    public synchronized void bowl() {
        var m = match();
        int legalSoFar = num(m.get("legalBalls"));
        int chance = random.nextInt(25);
        String extra = chance == 0 ? "WD" : chance == 1 ? "NB" : null;
        boolean legal = extra == null, freeHit = (Boolean) m.get("freeHit");
        // simplification: no run outs, so nobody can be out on a free hit
        boolean wicket = legal && !freeHit && random.nextInt(18) == 0;
        int offBat = wicket || "WD".equals(extra) ? 0 : new int[]{0, 0, 0, 1, 1, 1, 1, 2, 4, 6}[random.nextInt(10)];
        int runs = legal ? offBat : 1 + offBat; // a wide or no ball adds one penalty run
        int opener = num(m.get("firstBatting")), chaser = 3 - opener;
        // simplification: one batter at a time, no strike rotation
        String batter = batterName(m), bowler = bowlerName(m);

        String event = Commentary.event(runs, extra, wicket);
        String line = commentary.line(event, batter, bowler)
            .orElse(bowler + " to " + batter + ": " + (wicket ? "WICKET" : extra != null ? event : runs + " run(s)"));
        if ("NB".equals(extra) && offBat > 0) line += " (" + offBat + " off the bat)";
        if (freeHit) line = "FREE HIT: " + line;
        if (line.length() > 300) line = line.substring(0, 300);

        // one lock for store and send: a fan joining now gets this ball exactly once
        synchronized (socket) {
            // remember who played, so history stays right after the teams are changed
            db.update("insert ignore into games values(?,?,?,?,?,?,?)", m.get("game"), m.get("team" + opener),
                m.get("team" + opener + "Code"), m.get("team" + chaser), m.get("team" + chaser + "Code"), m.get("maxOvers"), m.get("toss"));
            db.update("insert into balls(game,innings,over_no,runs,legal,wicket,batter,bowler,commentary,extra) values(?,?,?,?,?,?,?,?,?,?)",
                m.get("game"), m.get("innings"), legalSoFar / 6 + 1, runs, legal, wicket, batter, bowler, line, extra);
            long seq = db.queryForObject("select max(seq) from balls", Long.class);
            var ball = socket.since(seq - 1).get(0);
            ball.put("match", match());
            socket.broadcast(ball);
        }
    }
}
