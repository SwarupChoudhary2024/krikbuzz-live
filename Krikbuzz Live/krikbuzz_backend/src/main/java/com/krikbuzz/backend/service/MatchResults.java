package com.krikbuzz.backend.service;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;

/** Who played and who won each match, worked out from the stored balls. */
@org.springframework.stereotype.Service
public class MatchResults {
    private final JdbcTemplate db;

    MatchResults(JdbcTemplate db) {
        this.db = db;
    }

    /** The last 50 matches, newest first. */
    public List<Map<String, Object>> recent(int currentGame) {
        var rows = db.queryForList("select game,innings,substring_index(min(batter),' ',1) team,sum(runs) runs,sum(wicket) wickets,"
            + "sum(legal) balls from balls where game>? group by game,innings order by game desc,innings", currentGame - 50);
        var settings = db.queryForMap("select * from match_settings where id=1");
        Map<Integer, Map<String, Object>> saved = new HashMap<>();
        for (var g : db.queryForList("select * from games where game>?", currentGame - 50)) saved.put(num(g.get("game")), g);
        Map<Integer, List<Map<String, Object>>> byGame = new LinkedHashMap<>();
        for (var r : rows) byGame.computeIfAbsent(num(r.get("game")), k -> new ArrayList<>()).add(r);

        List<Map<String, Object>> matches = new ArrayList<>();
        byGame.forEach((game, innings) -> {
            var info = saved.get(game);
            for (var i : innings) {
                String code = (String) i.get("team");
                // matches played before team names were saved only have the short name
                String name = code.equals(settings.get("code1")) ? (String) settings.get("team1")
                    : code.equals(settings.get("code2")) ? (String) settings.get("team2") : code;
                if (info != null) name = (String) info.get(num(i.get("innings")) == 1 ? "first_team" : "second_team");
                i.put("team", name);
            }
            var first = innings.get(0);
            var second = innings.size() > 1 ? innings.get(1) : null;
            int overs = num(info != null ? info.get("overs") : settings.get("overs"));
            String result = second == null ? null : outcome((String) first.get("team"), num(first.get("runs")),
                (String) second.get("team"), num(second.get("runs")), num(second.get("wickets")), num(second.get("balls")), overs * 6);
            Map<String, Object> m = new HashMap<>();
            m.put("game", game);
            m.put("innings", innings);
            m.put("toss", info == null ? null : info.get("toss"));
            m.put("finished", result != null);
            m.put("result", result != null ? result : game < currentGame ? "No result (match stopped early)" : "In progress");
            matches.add(m);
        });
        return matches;
    }

    /** The newest match that has a winner or a tie, or null. */
    public String lastResult(int currentGame) {
        return recent(currentGame).stream().filter(m -> (boolean) m.get("finished"))
            .map(m -> "Match " + m.get("game") + ": " + m.get("result")).findFirst().orElse(null);
    }

    /** Null while the second innings is still being played. */
    static String outcome(String first, int firstRuns, String second, int secondRuns, int wickets, int balls, int maxBalls) {
        if (secondRuns > firstRuns) return second + " won by " + plural(10 - wickets, "wicket");
        if (wickets < 10 && balls < maxBalls) return null;
        if (secondRuns == firstRuns) return "Match tied";
        return first + " won by " + plural(firstRuns - secondRuns, "run");
    }

    private static String plural(int n, String word) {
        return n + " " + word + (n == 1 ? "" : "s");
    }

    private static int num(Object o) {
        return ((Number) o).intValue();
    }
}
