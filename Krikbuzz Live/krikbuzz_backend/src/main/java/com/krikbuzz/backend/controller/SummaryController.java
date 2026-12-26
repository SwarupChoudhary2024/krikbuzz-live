package com.krikbuzz.backend.controller;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import com.krikbuzz.backend.service.AiService;
import com.krikbuzz.backend.service.MatchResults;
import com.krikbuzz.backend.simulator.BallSimulator;

@RestController
public class SummaryController {
    private final JdbcTemplate db;
    private final BallSimulator sim;
    private final AiService ai;
    private final MatchResults results;
    private final Map<String, Map<String, Object>> cache = new ConcurrentHashMap<>();

    SummaryController(JdbcTemplate db, BallSimulator sim, AiService ai, MatchResults results) {
        this.results = results;
        this.db = db;
        this.sim = sim;
        this.ai = ai;
    }

    @GetMapping("/api/matches/demo/summary")
    public Map<String, Object> summary() {
        var now = sim.match();
        var last = db.queryForList("select game,innings from balls where not (game=? and innings=?) order by seq desc limit 1",
            now.get("game"), now.get("innings"));
        if (last.isEmpty()) return Map.of("highlights", List.of());
        Object game = last.get(0).get("game"), innings = last.get(0).get("innings");
        var summary = new HashMap<>(cache.computeIfAbsent(game + "-" + innings, k -> build(game, innings)));
        String lastMatch = results.lastResult(((Number) now.get("game")).intValue());
        if (lastMatch != null) summary.put("lastMatch", lastMatch);
        return summary;
    }

    private Map<String, Object> build(Object game, Object innings) {
        String where = " from balls where game=? and innings=? ";
        var total = db.queryForMap("select sum(runs) r,sum(wicket) w" + where, game, innings);
        var bat = db.queryForMap("select batter n,sum(case when legal then runs when extra='NB' then runs-1 else 0 end) v" + where + "group by batter order by v desc limit 1", game, innings);
        var bowl = db.queryForMap("select bowler n,sum(wicket) v" + where + "group by bowler order by v desc limit 1", game, innings);
        var over = db.queryForMap("select over_no n,sum(runs) v" + where + "group by over_no order by v desc limit 1", game, innings);
        var highlights = List.of(
            "Top scorer: " + bat.get("n") + " (" + bat.get("v") + " runs)",
            "Best bowler: " + bowl.get("n") + " (" + bowl.get("v") + " wickets)",
            "Biggest over: over " + over.get("n") + " (" + over.get("v") + " runs)");
        var teams = db.queryForList("select first_team,second_team from games where game=?", game);
        String team = teams.isEmpty() ? "" : teams.get(0).get(((Number) innings).intValue() == 1 ? "first_team" : "second_team") + " ";
        String title = team + "innings ended at " + total.get("r") + "/" + total.get("w");
        title = Character.toUpperCase(title.charAt(0)) + title.substring(1);
        // numbers come only from SQL; the LLM adds a mood line that may not contain digits
        String text = ai.complete("Write one short sentence summing up this cricket innings. No digits, no number words.",
                title + ". " + String.join(". ", highlights))
            .filter(s -> !s.matches("(?s).*\\d.*")).orElse("");
        return Map.of("title", title, "text", text, "highlights", highlights);
    }
}
