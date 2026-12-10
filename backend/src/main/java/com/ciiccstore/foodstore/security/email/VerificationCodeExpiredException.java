package com.ciiccstore.foodstore.security.email;

/**
 * Thrown when a verification code has expired.
 * <p>
 * The message is generic on purpose: it must not reveal whether the
 * recipient email address exists in the system. Usable with
 * {@code ResponseStatusException} or a controller-scoped {@code @ExceptionHandler}.
 */
public class VerificationCodeExpiredException extends RuntimeException {

    public VerificationCodeExpiredException() {
        super("The verification code is invalid or has expired.");
    }

    public VerificationCodeExpiredException(String message) {
        super(message);
    }
}
