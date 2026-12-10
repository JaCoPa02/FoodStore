package com.ciiccstore.foodstore.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Tracks failed sign-in attempts per (normalized) email address and locks
 * accounts that exceed the allowed number of attempts within a time window.
 * <p>
 * Used on auth endpoints to rate limit password guessing and to lock out
 * accounts after repeated failures:
 * <ul>
 *   <li>{@link #validateNotLocked(String)} is checked before credentials are
 *       validated, so a locked email never reaches the authentication manager.</li>
 *   <li>{@link #recordFailedAttempt(String)} counts a failure and locks the
 *       email once the limit is reached.</li>
 *   <li>{@link #recordSuccess(String)} clears the record after a successful
 *       sign-in.</li>
 * </ul>
 * All messages and statuses are generic so no information about whether an
 * email exists leaks to the client.
 * <p>
 * State is kept in memory and resets on application restart, which is fine
 * for a single-node deployment. A clustered deployment should back this with
 * a shared store such as Redis.
 */
@Service
public class LoginAttemptService {

    private final Map<String, LoginAttemptRecord> attempts = new ConcurrentHashMap<>();

    @Value("${app.login.max-failed-attempts:5}")
    private int maxFailedAttempts;

    @Value("${app.login.lockout-duration-minutes:30}")
    private int lockoutDurationMinutes;

    @Value("${app.login.attempt-window-minutes:15}")
    private int attemptWindowMinutes;

    /**
     * Returns true while the email is locked out due to repeated failed
     * attempts.
     */
    public boolean isLocked(String email) {
        LoginAttemptRecord record = attempts.get(normalize(email));
        return record != null && record.isLocked(LocalDateTime.now());
    }

    /**
     * Returns the remaining lockout duration for the email, or zero when it
     * is not locked.
     */
    public Duration remainingLockout(String email) {
        LoginAttemptRecord record = attempts.get(normalize(email));
        LocalDateTime now = LocalDateTime.now();
        if (record == null || !record.isLocked(now)) {
            return Duration.ZERO;
        }
        return Duration.between(now, record.getLockedUntil());
    }

    /**
     * Throws {@link AccountLockedException} while the email is locked out.
     * Called before validating credentials on auth endpoints.
     */
    public void validateNotLocked(String email) {
        if (isLocked(email)) {
            throw new AccountLockedException(
                    "Too many failed sign-in attempts. Please try again later."
            );
        }
    }

    /**
     * Records a failed sign-in attempt for the email. Once the number of
     * failed attempts within the window reaches the limit, the email is
     * locked out for the configured duration.
     */
    public void recordFailedAttempt(String email) {
        String normalized = normalize(email);
        LocalDateTime now = LocalDateTime.now();

        // compute() runs atomically per key, so concurrent failures for the
        // same email cannot lose updates.
        attempts.compute(normalized, (key, record) -> {
            if (record == null || record.windowExpired(now, attemptWindowMinutes)) {
                record = new LoginAttemptRecord(now);
            }
            record.incrementFailed();
            if (record.getFailedAttempts() >= maxFailedAttempts) {
                record.lockUntil(now.plusMinutes(lockoutDurationMinutes));
            }
            return record;
        });
    }

    /**
     * Clears the failed-attempt record for the email, e. after a successful
     * sign-in.
     */
    public void recordSuccess(String email) {
        attempts.remove(normalize(email));
    }

    private String normalize(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    /**
     * Mutable record of failed attempts for one email. All mutations happen
     * inside {@link Map#compute} for its key, so no external locking is
     * needed for writes; volatile fields give readers visibility of updates.
     */
    private static class LoginAttemptRecord {

        private volatile LocalDateTime windowStart;
        private volatile int failedAttempts;
        private volatile LocalDateTime lockedUntil;

        LoginAttemptRecord(LocalDateTime windowStart) {
            this.windowStart = windowStart;
        }

        boolean windowExpired(LocalDateTime now, int windowMinutes) {
            return windowStart.plusMinutes(windowMinutes).isBefore(now);
        }

        boolean isLocked(LocalDateTime now) {
            return lockedUntil != null && !lockedUntil.isBefore(now);
        }

        void incrementFailed() {
            failedAttempts++;
        }

        void lockUntil(LocalDateTime lockedUntil) {
            this.lockedUntil = lockedUntil;
        }

        int getFailedAttempts() {
            return failedAttempts;
        }

        LocalDateTime getLockedUntil() {
            return lockedUntil;
        }
    }
}
