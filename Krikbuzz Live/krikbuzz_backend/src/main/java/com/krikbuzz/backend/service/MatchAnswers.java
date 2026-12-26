package com.krikbuzz.backend.service;

import java.util.*;
import java.util.function.BiFunction;
import java.util.regex.Pattern;

/** "Ask the match": common questions are answered from the data directly, the rest by a guarded LLM call. */
public final class MatchAnswers {
    public static final String REFUSAL = "I can't answer that from the match data.";
    private static final Pattern NAME = Pattern.compile("\\b[A-Z]{2,4} (Batter|Bowler) \\d+");
    private static final Pattern NUMBER = Pattern.compile("\\d+(\\.\\d+)?");
    private MatchAnswers() {}

    /** match is the current score; batters and bowlers are rows of {name, runs|wickets}, best first. */
    public static String answer(String question, Map<String, Object> match, List<Map<String, Object>> batters,
                                List<Map<String, Object>> bowlers, BiFunction<String, String, Optional<String>> llm) {
        String q = question.toLowerCase().trim().replaceAll("[?.!\\s]+$", "");
        if (q.matches("(who is |who's )?(the )?(top|highest)[ -]?(run[ -]?)?scorer|who (has )?(scored )?(the )?most runs") && !batters.isEmpty())
            return batters.get(0).get("name") + " is the top scorer with " + batters.get(0).get("runs") + " runs.";
        if (q.matches("how many wickets (have )?(fallen|gone)"))
            return match.get("wickets") + " wickets have fallen in this innings.";
        if (q.matches("(what is |what's )?(the )?(current )?run[ -]?rate"))
            return "The current run rate is " + match.get("runRate") + ".";
        if (q.matches("how many runs have been scored|(what is |what's )?(the )?(current )?score"))
            return "The score is " + match.get("runs") + "/" + match.get("wickets") + " after " + match.get("overs") + " overs.";

        Object first = match.getOrDefault("team1", "India"), second = match.getOrDefault("team2", "Australia");
        if (Objects.equals(match.get("firstBatting"), 2)) { Object swap = first; first = second; second = swap; }
        String facts = "Teams: " + first + " (bats first) and " + second
            + "\nToss: " + match.getOrDefault("toss", "not recorded")
            + "\nBatting now: " + (Objects.equals(match.get("innings"), 2) ? second + ", chasing" : first)
            + "\nCaptain of " + match.getOrDefault("team1", "India") + ": " + match.getOrDefault("team1Captain", "not recorded")
            + "\nCaptain of " + match.getOrDefault("team2", "Australia") + ": " + match.getOrDefault("team2Captain", "not recorded")
            + "\nOvers per innings: " + match.getOrDefault("maxOvers", "unknown")
            + "\nRuns: " + match.get("runs") + "\nWickets: " + match.get("wickets") + "\nOvers: " + match.get("overs")
            + "\nRun rate: " + match.get("runRate") + "\nTarget: " + match.getOrDefault("target", "not set yet")
            + "\nBatters in this game, best first: " + batters + "\nBowlers in this game, best first: " + bowlers;
        String answer = llm.apply("Answer only from FACTS. Never calculate or guess. If they do not answer it, reply exactly: "
            + REFUSAL + "\nFACTS:\n" + facts, question).orElse(REFUSAL);
        var players = new ArrayList<>(batters);
        players.addAll(bowlers);
        return grounded(answer, facts, players) && ownNumbers(answer, players) ? answer : REFUSAL;
    }

    /** Full names, numbered names, and a surname when only one player has it. Longest first. */
    private static Pattern names(List<Map<String, Object>> players) {
        var all = new ArrayList<String>();
        var surnames = new HashMap<String, Integer>();
        for (var p : players) {
            String name = String.valueOf(p.get("name"));
            all.add(name);
            if (!NAME.matcher(name).matches() && name.contains(" "))
                surnames.merge(name.substring(name.lastIndexOf(' ') + 1), 1, Integer::sum);
        }
        surnames.forEach((surname, count) -> { if (count == 1 && surname.length() > 2) all.add(surname); });
        all.sort(Comparator.comparingInt(String::length).reversed());
        var parts = new ArrayList<String>(all.stream().map(Pattern::quote).toList());
        parts.add(NAME.pattern());
        return Pattern.compile("(?<!\\p{L})(?:" + String.join("|", parts) + ")(?![\\p{L}\\d])");
    }

    /** A sentence naming players may only use those players' own runs or wickets. */
    static boolean ownNumbers(String answer, List<Map<String, Object>> players) {
        Pattern named = names(players);
        for (String sentence : answer.split("(?<=[.!?;])\\s+")) {
            var found = named.matcher(sentence).results().map(r -> r.group()).toList();
            if (found.isEmpty()) continue;
            var own = players.stream()
                .filter(p -> found.stream().anyMatch(n -> p.get("name").equals(n) || String.valueOf(p.get("name")).endsWith(" " + n)))
                .flatMap(p -> p.entrySet().stream()).filter(e -> !e.getKey().equals("name"))
                .map(e -> String.valueOf(e.getValue())).toList();
            if (!NUMBER.matcher(named.matcher(sentence).replaceAll("player")).results().allMatch(r -> own.contains(r.group())))
                return false;
        }
        return true;
    }

    /** Every numbered player and number in the answer must be in the facts. Digits inside names don't count as numbers. */
    static boolean grounded(String answer, String facts, List<Map<String, Object>> players) {
        Pattern named = names(players);
        var numbered = NAME.matcher(facts).results().map(r -> r.group()).toList();
        if (!NAME.matcher(answer).results().allMatch(r -> numbered.contains(r.group()))) return false;
        var known = NUMBER.matcher(named.matcher(facts).replaceAll("player")).results().map(r -> r.group()).toList();
        return NUMBER.matcher(named.matcher(answer).replaceAll("player")).results().allMatch(r -> known.contains(r.group()));
    }
}
