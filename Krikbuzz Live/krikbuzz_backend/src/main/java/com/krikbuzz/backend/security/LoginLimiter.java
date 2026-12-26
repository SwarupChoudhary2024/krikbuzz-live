package com.krikbuzz.backend.security;

import java.util.*;

/** Blocks an email for 10 minutes after 10 wrong passwords. Kept in memory (single instance). */
public class LoginLimiter {
    static final int MAX_FAILURES = 10;
    static final long WINDOW_MS = 600_000;
    private final Map<String, Deque<Long>> failures = new HashMap<>();

    /** Counts the attempt up front, so parallel guesses can't slip past. False means blocked. */
    public synchronized boolean tryAttempt(String email, long now) {
        failures.values().removeIf(t -> now - t.peekLast() >= WINDOW_MS);
        var times = failures.computeIfAbsent(email, k -> new ArrayDeque<>());
        while (!times.isEmpty() && now - times.peekFirst() >= WINDOW_MS) times.pollFirst();
        if (times.size() >= MAX_FAILURES) return false;
        times.addLast(now);
        return true;
    }

    public synchronized void succeeded(String email) {
        failures.remove(email);
    }
}
