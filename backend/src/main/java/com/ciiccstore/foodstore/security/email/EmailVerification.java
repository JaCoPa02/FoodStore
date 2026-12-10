package com.ciiccstore.foodstore.security.email;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/**
 * A single-use, time-bound email verification code record. Codes are scoped
 * by (email, purpose) so a code issued for one purpose cannot be reused for
 * another. Only the secure hash of the code is stored, never plaintext.
 */
@Entity
@Table(
        name = "email_verifications",
        uniqueConstraints = {
                @jakarta.persistence.UniqueConstraint(
                        name = "uk_email_verifications_email_purpose_unused",
                        columnNames = {"email", "purpose", "used"}
                )
        }
)
public class EmailVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String email;

    @Column(nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    private EmailVerificationPurpose purpose;

    @Column(nullable = false, length = 255)
    private String codeHash;

    @Column(nullable = false)
    private LocalDateTime expiryAt;

    @Column(nullable = false)
    private int attemptCount = 0;

    @Column(nullable = false)
    private int maxAttempts = 5;

    @Column(nullable = false)
    private boolean used = false;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = true)
    private LocalDateTime lastSentAt;

    public EmailVerification() {
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        if (this.lastSentAt == null) {
            this.lastSentAt = now;
        }
    }

    // ---- id ----
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    // ---- email ----
    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    // ---- purpose ----
    public EmailVerificationPurpose getPurpose() {
        return purpose;
    }

    public void setPurpose(EmailVerificationPurpose purpose) {
        this.purpose = purpose;
    }

    // ---- codeHash ----
    public String getCodeHash() {
        return codeHash;
    }

    public void setCodeHash(String codeHash) {
        this.codeHash = codeHash;
    }

    // ---- expiryAt ----
    public LocalDateTime getExpiryAt() {
        return expiryAt;
    }

    public void setExpiryAt(LocalDateTime expiryAt) {
        this.expiryAt = expiryAt;
    }

    // ---- attemptCount ----
    public int getAttemptCount() {
        return attemptCount;
    }

    public void setAttemptCount(int attemptCount) {
        this.attemptCount = attemptCount;
    }

    // ---- maxAttempts ----
    public int getMaxAttempts() {
        return maxAttempts;
    }

    public void setMaxAttempts(int maxAttempts) {
        this.maxAttempts = maxAttempts;
    }

    // ---- used ----
    public boolean isUsed() {
        return used;
    }

    public void setUsed(boolean used) {
        this.used = used;
    }

    // ---- createdAt ----
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    // ---- lastSentAt ----
    public LocalDateTime getLastSentAt() {
        return lastSentAt;
    }

    public void setLastSentAt(LocalDateTime lastSentAt) {
        this.lastSentAt = lastSentAt;
    }

    // ---- domain methods ----

    /**
     * True if the current time is at or past the expiry instant.
     */
    public boolean isExpired() {
        return !LocalDateTime.now().isBefore(expiryAt);
    }

    /**
     * True if the number of failed attempts has reached the configured max.
     */
    public boolean isMaxAttemptsReached() {
        return attemptCount >= maxAttempts;
    }

    /**
     * Records one failed verification attempt.
     */
    public void incrementAttempts() {
        this.attemptCount = attemptCount + 1;
    }

    /**
     * Marks this record as consumed so it cannot be verified again.
     */
    public void markUsed() {
        this.used = true;
    }
}
