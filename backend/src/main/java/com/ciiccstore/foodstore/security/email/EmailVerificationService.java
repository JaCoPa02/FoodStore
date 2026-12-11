package com.ciiccstore.foodstore.security.email;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class EmailVerificationService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final EmailVerificationRepository repository;
    private final EmailService emailService;

    @Value("${app.verification.code.expiry-minutes:5}")
    private int expiryMinutes;

    @Value("${app.verification.code.max-attempts:5}")
    private int maxAttempts;

    @Value("${app.verification.code.length:6}")
    private int codeLength;

    @Value("${app.verification.code.resend-cooldown-seconds:60}")
    private long resendCooldownSeconds;

    public EmailVerificationService(
            EmailVerificationRepository repository,
            EmailService emailService
    ) {
        this.repository = repository;
        this.emailService = emailService;
    }

    /**
     * Generates a new verification code, stores its secure hash, sends it by
     * email, and invalidates any previously unused codes for the same
     * email+purpose. Generic outcome to avoid email enumeration.
     *
     * @throws VerificationCodeRateLimitedException 429 if a code was sent for
     *                                              the same email+purpose within
     *                                              the resend cooldown.
     */
    public void initiateVerification(String email, EmailVerificationPurpose purpose) {
        String normalizedEmail = normalize(email);

        Optional<EmailVerification> last =
                repository.findFirstByEmailAndPurposeOrderByCreatedAtDesc(
                        normalizedEmail, purpose
                );

        if (last.isPresent()) {
            EmailVerification previous = last.get();
            LocalDateTime earliestResend =
                    previous.getLastSentAt().plusSeconds(resendCooldownSeconds);
            if (!previous.isExpired() && LocalDateTime.now().isBefore(earliestResend)) {
                throwRateLimited();
            }
        }

        // Delete all previously issued codes for this email+purpose so
        // only the most recently issued code can be verified.
        // We delete instead of marking-as-used because the unique constraint
        // on (email, purpose, used) would be violated if a used record already
        // exists for the same email+purpose.
        repository.deleteByEmailAndPurpose(normalizedEmail, purpose);

        String code = generateSecureCode();
        String codeHash = hashCode(code);

        LocalDateTime now = LocalDateTime.now();

        EmailVerification record = new EmailVerification();
        record.setEmail(normalizedEmail);
        record.setPurpose(purpose);
        record.setCodeHash(codeHash);
        record.setExpiryAt(now.plusMinutes(expiryMinutes));
        record.setAttemptCount(0);
        record.setMaxAttempts(maxAttempts);
        record.setUsed(false);
        record.setCreatedAt(now);
        record.setLastSentAt(now);

        repository.save(record);

        String subject = "Your FoodStore verification code";
        String body = buildEmailBody(code, purpose);
        emailService.sendVerificationCode(normalizedEmail, subject, body);
    }

    /**
     * Verifies a supplied code against the most recent unused non-expired
     * record for the email+purpose. Generic failure messages on every branch
     * to avoid leaking whether an email or code is valid.
     *
     * @return true when the code matches and the record is marked as used.
     */
    @Transactional(noRollbackFor = VerificationCodeInvalidException.class)
    public boolean verifyCode(
            String email,
            EmailVerificationPurpose purpose,
            String code
    ) {
        String normalizedEmail = normalize(email);

        List<EmailVerification> candidates =
                repository.findByEmailAndPurposeAndUsedFalseOrderByCreatedAtDesc(
                        normalizedEmail, purpose
                );

        EmailVerification record = candidates.stream()
                .filter(candidate -> !candidate.isExpired())
                .findFirst()
                .orElse(null);

        if (record == null) {
            return throwInvalidCode();
        }

        if (record.isMaxAttemptsReached()) {
            return throwRateLimited();
        }

        record.incrementAttempts();

        boolean matches = MessageDigest.isEqual(
                record.getCodeHash().getBytes(StandardCharsets.UTF_8),
                hashCode(code).getBytes(StandardCharsets.UTF_8)
        );

        if (matches) {
            record.markUsed();
            repository.save(record);
            return true;
        }

        repository.save(record);
        return throwInvalidCode();
    }

    public boolean hasUsableCode(
        String email,
        EmailVerificationPurpose purpose
    ) {
        String normalizedEmail = normalize(email);

        return repository
                .findByEmailAndPurposeAndUsedFalseOrderByCreatedAtDesc(
                        normalizedEmail,
                        purpose
                )
                .stream()
                .anyMatch(record ->
                        !record.isExpired()
                                && !record.isMaxAttemptsReached()
                );
    }

    /**
     * Indicates whether a resend is currently allowed for the email+purpose
     * (respecting the resend cooldown). Generic result — no email leakage.
     */
    public boolean canResend(String email, EmailVerificationPurpose purpose) {
        String normalizedEmail = normalize(email);

        Optional<EmailVerification> last =
                repository.findFirstByEmailAndPurposeOrderByCreatedAtDesc(
                        normalizedEmail, purpose
                );

        if (last.isEmpty()) {
            return true;
        }

        EmailVerification record = last.get();
        LocalDateTime earliestResend =
                record.getLastSentAt().plusSeconds(resendCooldownSeconds);

        return LocalDateTime.now().isAfter(earliestResend) || record.isExpired();
    }

    /**
     * Indicates whether the email has completed email verification for guest
     * data sync (a verification code for the GUEST_SYNC purpose was
     * successfully used).
     */
    public boolean isSyncVerified(String email) {
        String normalizedEmail = normalize(email);
        return repository.existsByEmailAndPurposeAndUsedTrue(
                normalizedEmail, EmailVerificationPurpose.GUEST_SYNC
        );
    }

    // ---- private helpers ----

    private String normalize(String email) {
        if (email == null) {
            return "";
        }
        return email.trim().toLowerCase();
    }

    private String generateSecureCode() {
        StringBuilder code = new StringBuilder(codeLength);
        for (int i = 0; i < codeLength; i++) {
            code.append(SECURE_RANDOM.nextInt(10));
        }
        return code.toString();
    }

    private String hashCode(String code) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(code.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 digest is unavailable.", exception);
        }
    }

    private String buildEmailBody(String code, EmailVerificationPurpose purpose) {
        return "Your FoodStore verification code is: " + code +
                "\nPurpose: " + purpose.getDescription() +
                "\nThis code expires in " + expiryMinutes + " minutes." +
                "\nIf you did not request this code, please ignore this email.";
    }

    // ---- generic error factories (no email/code enumeration) ----

    /**
     * Deletes all verification records for an email+purpose.
     */
    public void invalidateUnusedCodes(String email, EmailVerificationPurpose purpose) {
        repository.deleteByEmailAndPurpose(normalize(email), purpose);
    }

    private boolean throwInvalidCode() {
        throw new VerificationCodeInvalidException(
                "The verification code is invalid or has expired."
        );
    }

    private boolean throwRateLimited() {
        throw new VerificationCodeRateLimitedException(
                "Too many verification attempts. Please request a new code."
        );
    }
}
