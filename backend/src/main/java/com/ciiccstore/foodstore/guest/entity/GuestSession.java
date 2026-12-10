package com.ciiccstore.foodstore.guest.entity;

import com.ciiccstore.foodstore.customer.UserAccount;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "guest_sessions")
public class GuestSession {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(nullable = false, length = 64)
    private String secretHash;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "claimed_by_customer_id")
    private UserAccount claimedBy;

    private LocalDateTime claimedAt;

    @Column(nullable = false)
    private boolean guestCartKeptSeparate = false;

    public GuestSession() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getSecretHash() {
        return secretHash;
    }

    public void setSecretHash(String secretHash) {
        this.secretHash = secretHash;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public UserAccount getClaimedBy() {
        return claimedBy;
    }

    public void setClaimedBy(UserAccount claimedBy) {
        this.claimedBy = claimedBy;
    }

    public LocalDateTime getClaimedAt() {
        return claimedAt;
    }

    public void setClaimedAt(LocalDateTime claimedAt) {
        this.claimedAt = claimedAt;
    }

    public boolean isGuestCartKeptSeparate() {
        return guestCartKeptSeparate;
    }

    public void setGuestCartKeptSeparate(boolean guestCartKeptSeparate) {
        this.guestCartKeptSeparate = guestCartKeptSeparate;
    }
}