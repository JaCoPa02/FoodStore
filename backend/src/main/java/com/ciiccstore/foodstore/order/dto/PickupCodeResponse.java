package com.ciiccstore.foodstore.order.dto;

import java.time.LocalDateTime;

/**
 * Response returned when a customer/guest generates a pickup code for their
 * READY order. The raw 6-digit code is returned so the customer can present it
 * to staff at pickup.
 */
public class PickupCodeResponse {

    private String pickupCode;
    private LocalDateTime expiresAt;

    public PickupCodeResponse() {
    }

    public PickupCodeResponse(String pickupCode, LocalDateTime expiresAt) {
        this.pickupCode = pickupCode;
        this.expiresAt = expiresAt;
    }

    public String getPickupCode() {
        return pickupCode;
    }

    public void setPickupCode(String pickupCode) {
        this.pickupCode = pickupCode;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }
}
