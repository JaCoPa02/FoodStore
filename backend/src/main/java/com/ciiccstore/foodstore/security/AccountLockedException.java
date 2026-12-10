package com.ciiccstore.foodstore.security;

/**
 * Thrown when an email is temporarily locked out after too many failed
 * sign-in attempts.
 * <p>
 * The message is generic on purpose: it must not reveal whether the
 * email address exists in the system (prevents email enumeration).
 */
public class AccountLockedException extends RuntimeException {

    public AccountLockedException() {
        this("Too many failed sign-in attempts. Please try again later.");
    }

    public AccountLockedException(String message) {
        super(message);
    }
}
