package com.krikbuzz.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
import org.junit.jupiter.api.Test;

class PlayersTest {
    @Test void checksNumbersAgainstRealNames() {
        List<Map<String, Object>> players = List.of(Map.of("name", "Asha Rao", "runs", 30), Map.of("name", "Ben Cole", "runs", 12));
        assertTrue(MatchAnswers.ownNumbers("Asha Rao has 30 runs.", players));
        assertFalse(MatchAnswers.ownNumbers("Ben Cole has 30 runs.", players));
        assertFalse(MatchAnswers.ownNumbers("Cole has 30 runs.", players));
    }
}
