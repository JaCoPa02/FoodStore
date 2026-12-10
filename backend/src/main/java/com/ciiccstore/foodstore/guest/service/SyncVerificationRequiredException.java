package com.ciiccstore.foodstore.guest.service;

/**
 * Thrown when guest data synchronization requires email verification
 * before the guest cart and orders can be merged into the customer's account.
 * Carries the customer's email so the controller can send a verification code.
 */
public class SyncVerificationRequiredException extends RuntimeException {

    private final String email;

    public SyncVerificationRequiredException(String email) {
        super("Guest data sync requires email verification.");
        this.email = email;
    }

    public String getEmail() {
        return email;
    }
}
