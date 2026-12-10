package com.ciiccstore.foodstore.security;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoginAttemptServiceTest {

    private LoginAttemptService service(int maxFailedAttempts) {
        LoginAttemptService service = new LoginAttemptService();
        ReflectionTestUtils.setField(service, "maxFailedAttempts", maxFailedAttempts);
        ReflectionTestUtils.setField(service, "lockoutDurationMinutes", 30);
        ReflectionTestUtils.setField(service, "attemptWindowMinutes", 15);
        return service;
    }

    @Test
    void isNotLockedBeforeAnyAttempts() {
        LoginAttemptService service = service(5);

        assertFalse(service.isLocked("alice@example.com"));
        assertTrue(service.remainingLockout("alice@example.com").isZero());
    }

    @Test
    void locksOutAfterMaxFailedAttemptsWithinWindow() {
        LoginAttemptService service = service(3);

        service.recordFailedAttempt("alice@example.com");
        service.recordFailedAttempt("alice@example.com");
        assertFalse(service.isLocked("alice@example.com"));

        service.recordFailedAttempt("alice@example.com");
        assertTrue(service.isLocked("alice@example.com"));
        assertTrue(service.remainingLockout("alice@example.com").isPositive());
        assertTrue(service.remainingLockout("alice@example.com").compareTo(Duration.ofMinutes(30)) <= 0);
    }

    @Test
    void locksOutIsPerEmail() {
        LoginAttemptService service = service(1);

        service.recordFailedAttempt("alice@example.com");
        assertTrue(service.isLocked("alice@example.com"));
        assertFalse(service.isLocked("bob@example.com"));
    }

    @Test
    void successfulSignInClearsFailedAttempts() {
        LoginAttemptService service = service(3);

        service.recordFailedAttempt("alice@example.com");
        service.recordFailedAttempt("alice@example.com");
        service.recordSuccess("alice@example.com");

        assertFalse(service.isLocked("alice@example.com"));
        service.recordFailedAttempt("alice@example.com");
        service.recordFailedAttempt("alice@example.com");
        assertFalse(service.isLocked("alice@example.com"));
    }

    @Test
    void attemptsExpireAfterTheWindow() {
        LoginAttemptService service = service(3);
        ReflectionTestUtils.setField(service, "attemptWindowMinutes", -10);

        service.recordFailedAttempt("alice@example.com");
        service.recordFailedAttempt("alice@example.com");
        assertFalse(service.isLocked("alice@example.com"));
    }

    @Test
    void normalizesEmailBeforeTracking() {
        LoginAttemptService service = service(2);

        service.recordFailedAttempt("  Alice@Example.COM ");
        service.recordFailedAttempt("alice@example.com");
        assertTrue(service.isLocked("ALICE@EXAMPLE.COM"));
    }
}
