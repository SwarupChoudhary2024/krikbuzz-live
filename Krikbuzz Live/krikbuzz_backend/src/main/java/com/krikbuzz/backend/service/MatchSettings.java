package com.krikbuzz.backend.service;

import java.util.*;
import java.util.regex.Pattern;

/** What the admin can change about the match. */
public record MatchSettings(String name, String team1, String code1, String flag1,
                            String team2, String code2, String flag2, int overs,
                            int tossWinner, String tossDecision,
                            List<String> team1Players, List<String> team2Players,
                            String team1Captain, String team2Captain) {
    private static final Pattern NAME = Pattern.compile("[\\p{L}\\p{N} .,'&()-]{1,60}");
    private static final Pattern TEAM = Pattern.compile("[\\p{L} .'&-]{1,30}");
    private static final Pattern CODE = Pattern.compile("[A-Z]{2,4}");
    private static final Pattern FLAG = Pattern.compile("([a-z]{2}(-[a-z]{3})?)?"); // "in", "gb-eng" or none

    /** Throws IllegalArgumentException with a message for the admin. */
    public static MatchSettings from(Map<String, Object> body) {
        var s = new MatchSettings(
            text(body, "name", NAME, "Match name must be 1 to 60 characters"),
            text(body, "team1", TEAM, "Team 1 name must be 1 to 30 letters"),
            text(body, "team1Code", CODE, "Team 1 short name must be 2 to 4 capital letters"),
            text(body, "team1Flag", FLAG, "Choose a flag for team 1 from the list"),
            text(body, "team2", TEAM, "Team 2 name must be 1 to 30 letters"),
            text(body, "team2Code", CODE, "Team 2 short name must be 2 to 4 capital letters"),
            text(body, "team2Flag", FLAG, "Choose a flag for team 2 from the list"),
            body.get("overs") instanceof Number n && n.doubleValue() == n.intValue() ? n.intValue() : 0,
            body.get("tossWinner") instanceof Number t ? t.intValue() : 0,
            "bowl".equals(body.get("tossDecision")) ? "bowl" : "bat",
            players(body, "team1Players", 1), players(body, "team2Players", 2),
            captain(body, "team1Captain", 1), captain(body, "team2Captain", 2));
        checkCaptain(s.team1Captain, s.team1Players, 1);
        checkCaptain(s.team2Captain, s.team2Players, 2);
        var seen = new HashSet<String>();
        for (var list : List.of(s.team1Players, s.team2Players))
            for (String player : list)
                if (!seen.add(player.toLowerCase())) throw new IllegalArgumentException("Player names must be different: " + player);
        if (s.tossWinner < 0 || s.tossWinner > 2) throw new IllegalArgumentException("Choose the toss winner from the list");
        if (s.overs < 1 || s.overs > 50) throw new IllegalArgumentException("Overs must be a whole number from 1 to 50");
        if (s.team1.equalsIgnoreCase(s.team2) || s.code1.equals(s.code2))
            throw new IllegalArgumentException("The two teams must have different names and short names");
        return s;
    }

    private static final Pattern PLAYER = Pattern.compile("\\p{L}[\\p{L} .'-]{0,29}");

    /** Either no names (players are numbered) or all 11, in batting order. */
    private static List<String> players(Map<String, Object> body, String key, int team) {
        if (!(body.get(key) instanceof List<?> raw)) return List.of();
        var names = raw.stream().map(n -> String.valueOf(n).trim()).filter(n -> !n.isEmpty()).toList();
        if (names.isEmpty()) return names;
        if (names.size() != 11) throw new IllegalArgumentException("Team " + team + " needs 11 player names, or none");
        for (String name : names)
            if (!PLAYER.matcher(name).matches())
                throw new IllegalArgumentException("Player names must be 1 to 30 letters: " + name);
        return names;
    }

    private static String captain(Map<String, Object> body, String key, int team) {
        String name = body.get(key) instanceof String v ? v.trim() : "";
        if (!name.isEmpty() && !PLAYER.matcher(name).matches())
            throw new IllegalArgumentException("Team " + team + " captain name must be 1 to 30 letters");
        return name;
    }

    private static void checkCaptain(String captain, List<String> players, int team) {
        if (!captain.isEmpty() && !players.isEmpty() && !players.contains(captain))
            throw new IllegalArgumentException("Team " + team + " captain must be one of its 11 players");
    }

    private static String text(Map<String, Object> body, String key, Pattern allowed, String message) {
        String value = body.get(key) instanceof String v ? v.trim() : "";
        if (!allowed.matcher(value).matches()) throw new IllegalArgumentException(message);
        return value;
    }
}
