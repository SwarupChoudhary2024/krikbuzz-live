package com.krikbuzz.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
import org.junit.jupiter.api.Test;

class LogicTest {
    @Test void namesEvents() {
        assertEquals("wide", Commentary.event(1, "WD", false));
        assertEquals("no ball", Commentary.event(5, "NB", false));
        assertEquals("wicket", Commentary.event(0, null, true));
    }

    @Test void rejectsNumberGivenToWrongPlayer() {
        List<Map<String, Object>> players = List.of(Map.of("name", "IND Batter 1", "runs", 30), Map.of("name", "IND Batter 2", "runs", 12));
        assertTrue(MatchAnswers.ownNumbers("IND Batter 1 has 30 runs.", players));
        assertFalse(MatchAnswers.ownNumbers("IND Batter 2 has 30 runs.", players));
    }
}
