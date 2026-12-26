package com.krikbuzz.backend.controller;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class ScoringTest {
    @Test void scoresBuckets() {
        assertEquals(10, ApiController.points(5, "0-5"));
        assertEquals(10, ApiController.points(6, "6-10"));
        assertEquals(10, ApiController.points(11, "11+"));
        assertEquals(3, ApiController.points(6, "0-5"));
        assertEquals(0, ApiController.points(11, "0-5"));
    }

    @Test void checksPasswordStrength() {
        assertTrue(PasswordController.strong("Abcdef1!"));
        assertFalse(PasswordController.strong("abcdefgh"));
    }
}
