package com.krikbuzz.backend.security;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class LoginLimiterTest {
    @Test void blocksAfterTooManyFailuresThenRecovers() {
        var limiter = new LoginLimiter();
        for (int i = 0; i < LoginLimiter.MAX_FAILURES; i++) assertTrue(limiter.tryAttempt("a@b.com", i));
        assertFalse(limiter.tryAttempt("a@b.com", 100));
        assertTrue(limiter.tryAttempt("other@b.com", 100));
        assertTrue(limiter.tryAttempt("a@b.com", LoginLimiter.WINDOW_MS + 100));
    }
}
