package com.krikbuzz.backend.service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.BiFunction;

/**
 * AI commentary templates, one batch of lines per kind of delivery.
 * The ball loop only reads from this cache, so it never waits for the LLM.
 * The whole cache costs one successful request per event (8 in total).
 */
public class Commentary {
    static final List<String> EVENTS = List.of("dot ball", "single", "two runs", "four", "six", "wicket", "wide", "no ball");
    private final BiFunction<String, String, Optional<String>> llm;
    private final Map<String, List<String>> lines = new ConcurrentHashMap<>();
    private final Random random = new Random();
    private int skip, failures;

    public Commentary(BiFunction<String, String, Optional<String>> llm) {
        this.llm = llm;
    }

    public static String event(int runs, String extra, boolean wicket) {
        if (extra != null) return "WD".equals(extra) ? "wide" : "no ball";
        if (wicket) return "wicket";
        return switch (runs) { case 0 -> "dot ball"; case 1 -> "single"; case 2 -> "two runs"; case 4 -> "four"; default -> "six"; };
    }

    /** Call on a slow timer. Makes at most one LLM request and backs off when it fails. */
    public synchronized void refill() {
        if (skip > 0) { skip--; return; }
        var missing = EVENTS.stream().filter(e -> !lines.containsKey(e)).findFirst();
        if (missing.isEmpty()) return;
        var usable = llm.apply("Write 6 different short cricket commentary lines for the event, one per line, no numbering. "
                + "Every line must contain the text {batter} and may contain {bowler}. Never use digits.", missing.get())
            .map(text -> text.lines().map(String::trim)
                .filter(s -> s.contains("{batter}") && s.length() <= 200 && !s.matches(".*\\d.*"))
                .toList())
            .orElse(List.of());
        if (usable.isEmpty()) {
            failures = Math.min(failures + 1, 5);
            skip = (1 << failures) - 1;
        } else {
            failures = 0;
            lines.put(missing.get(), usable);
        }
    }

    public Optional<String> line(String event, String batter, String bowler) {
        var pool = lines.get(event);
        if (pool == null) return Optional.empty();
        return Optional.of(pool.get(random.nextInt(pool.size())).replace("{batter}", batter).replace("{bowler}", bowler));
    }
}
