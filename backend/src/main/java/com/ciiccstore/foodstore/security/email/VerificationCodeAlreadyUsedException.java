package com.ciiccstore.foodstore.security.email;

/**
 * Thrown when a verification code has already been consumed by a previous
 * successful verification.
 * <p>
 * The message is generic on purpose: it must not reveal whether the
 * recipient email address exists in the system. Usable with
 * {@code ResponseStatusException} or a controller-scoped {@code @ExceptionHandler}.
 */
public class VerificationCodeAlreadyUsedException extends RuntimeException {

    public VerificationCodeAlreadyUsedException() {
        super("This verification code has already been used.");
    }

    public VerificationCodeAlreadyUsedException(String message) {
        super(message);
    }
}
