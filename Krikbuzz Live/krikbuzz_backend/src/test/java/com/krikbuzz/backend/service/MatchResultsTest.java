package com.krikbuzz.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class MatchResultsTest {
    @Test void namesTheWinner() {
        assertEquals("Australia won by 6 wickets", MatchResults.outcome("India", 150, "Australia", 151, 4, 100, 120));
        assertEquals("India won by 1 run", MatchResults.outcome("India", 150, "Australia", 149, 5, 120, 120));
        assertEquals("Match tied", MatchResults.outcome("India", 150, "Australia", 150, 10, 90, 120));
        assertTrue(MatchResults.outcome("India", 150, "Australia", 80, 2, 60, 120) == null);
    }
}
