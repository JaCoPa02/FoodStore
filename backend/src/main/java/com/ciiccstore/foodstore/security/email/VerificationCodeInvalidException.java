package com.ciiccstore.foodstore.security.email;

/**
 * Thrown when a verification code does not match the stored code hash.
 * <p>
 * The message is generic on purpose: it must not reveal whether the
 * recipient email address exists in the system. Usable with
 * {@code ResponseStatusException} or a controller-scoped {@code @ExceptionHandler}.
 */
public class VerificationCodeInvalidException extends RuntimeException {

    public VerificationCodeInvalidException() {
        super("The verification code is invalid or has expired.");
    }

    public VerificationCodeInvalidException(String message) {
        super(message);
    }
}
