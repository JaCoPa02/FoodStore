package com.ciiccstore.foodstore.guest.service;

import com.ciiccstore.foodstore.guest.entity.GuestSession;
import com.ciiccstore.foodstore.guest.repository.GuestSessionRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;

@Service
@Transactional
public class GuestSessionService {

    public static final String COOKIE_NAME = "FOODSTORE_GUEST_SESSION";

    private static final int SESSION_LIFETIME_DAYS = 365;

    private final GuestSessionRepository repository;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.guest-session.cookie-secure:false}")
    private boolean cookieSecure;

    public GuestSessionService(GuestSessionRepository repository) {
        this.repository = repository;
    }

    public SessionResult getOrCreateSession(String cookieValue) {

        GuestSession existing = findValidSession(cookieValue);

        if (existing != null) {
            return new SessionResult(existing.getId(), cookieValue);
        }

        String sessionId = UUID.randomUUID().toString();
        String secret = generateSecret();

        LocalDateTime now = LocalDateTime.now();

        GuestSession session = new GuestSession();
        session.setId(sessionId);
        session.setSecretHash(hashSecret(secret));
        session.setCreatedAt(now);
        session.setExpiresAt(now.plusDays(SESSION_LIFETIME_DAYS));

        repository.save(session);

        return new SessionResult(
                sessionId,
                sessionId + "." + secret
        );
    }

    @Transactional(readOnly = true)
    public void validateSession(String guestSessionId, String cookieValue) {

        if (guestSessionId == null || guestSessionId.isBlank()) {
            throw unauthorized();
        }

        GuestSession session = findValidSession(cookieValue);

        if (session == null || !session.getId().equals(guestSessionId)) {
            throw unauthorized();
        }
    }

    /**
     * Validates the guest cookie and retrieves the session with a database
     * write lock. Use this method when claiming a guest session for an account.
     */
    public GuestSession validateAndGetSessionForUpdate(
            String guestSessionId,
            String cookieValue
    ) {

        if (guestSessionId == null || guestSessionId.isBlank()) {
            throw unauthorized();
        }

        CookieParts parts = parseCookie(cookieValue);

        if (parts == null || !parts.sessionId().equals(guestSessionId)) {
            throw unauthorized();
        }

        GuestSession session = repository
                .findByIdForUpdate(parts.sessionId())
                .orElse(null);

        if (!isValidSecret(session, parts.secret())) {
            throw unauthorized();
        }

        return session;
    }

    private GuestSession findValidSession(String cookieValue) {

        CookieParts parts = parseCookie(cookieValue);

        if (parts == null) {
            return null;
        }

        GuestSession session = repository
                .findById(parts.sessionId())
                .orElse(null);

        return isValidSecret(session, parts.secret()) ? session : null;
    }

    private CookieParts parseCookie(String cookieValue) {

        if (cookieValue == null || cookieValue.isBlank()) {
            return null;
        }

        int separator = cookieValue.indexOf('.');

        if (separator <= 0 || separator == cookieValue.length() - 1) {
            return null;
        }

        return new CookieParts(
                cookieValue.substring(0, separator),
                cookieValue.substring(separator + 1)
        );
    }

    private boolean isValidSecret(GuestSession session, String secret) {

        if (session == null) {
            return false;
        }

        if (session.getExpiresAt().isBefore(LocalDateTime.now())) {
            return false;
        }

        String suppliedHash = hashSecret(secret);

        return MessageDigest.isEqual(
                session.getSecretHash().getBytes(StandardCharsets.UTF_8),
                suppliedHash.getBytes(StandardCharsets.UTF_8)
        );
    }

    private String generateSecret() {

        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    private String hashSecret(String secret) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    secret.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder().encodeToString(hash);

        } catch (Exception exception) {
            throw new IllegalStateException(
                    "Unable to secure guest session.",
                    exception
            );
        }
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Guest session is invalid or expired. Please refresh the page."
        );
    }

    public boolean isCookieSecure() {
        return cookieSecure;
    }

    private record CookieParts(String sessionId, String secret) {
    }

    public record SessionResult(
            String guestSessionId,
            String cookieValue
    ) {
    }
}