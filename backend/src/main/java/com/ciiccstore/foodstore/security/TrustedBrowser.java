package com.ciiccstore.foodstore.security;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * A "trust this browser" record created when a customer checks the trust
 * checkbox during OTC login. While the record is unexpired, subsequent logins
 * from the same email + deviceId skip the verification-code step and go
 * straight to session establishment after password validation.
 * <p>
 * A different browser (different deviceId) or an expired record requires the
 * full OTC flow again.
 */
@Entity
@Table(
        name = "trusted_browsers",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_trusted_browsers_email_device",
                        columnNames = {"email", "deviceId"}
                )
        }
)
public class TrustedBrowser {

    @Id
    private String id;

    @Column(nullable = false, length = 150)
    private String email;

    @Column(nullable = false, length = 255)
    private String deviceId;

    @Column(nullable = false, length = 500)
    private String userAgent;

    @Column(nullable = true, length = 45)
    private String ipAddress;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public TrustedBrowser() {
    }

    public TrustedBrowser(String email, String deviceId, String userAgent, String ipAddress, int trustDays) {
        this.id = UUID.randomUUID().toString();
        this.email = email;
        this.deviceId = deviceId;
        this.userAgent = userAgent;
        this.ipAddress = ipAddress;
        this.createdAt = LocalDateTime.now();
        this.expiresAt = this.createdAt.plusDays(trustDays);
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getDeviceId() {
        return deviceId;
    }

    public void setDeviceId(String deviceId) {
        this.deviceId = deviceId;
    }

    public String getUserAgent() {
        return userAgent;
    }

    public void setUserAgent(String userAgent) {
        this.userAgent = userAgent;
    }

    public String getIpAddress() {
        return ipAddress;
    }

    public void setIpAddress(String ipAddress) {
        this.ipAddress = ipAddress;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    /**
     * True if the trust record has expired and should no longer be honored.
     */
    public boolean isExpired() {
        return !LocalDateTime.now().isBefore(expiresAt);
    }
}
