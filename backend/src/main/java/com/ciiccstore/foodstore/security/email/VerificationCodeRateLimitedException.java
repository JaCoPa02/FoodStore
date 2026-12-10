package com.ciiccstore.foodstore.security.email;

/**
 * Thrown when the maximum number of failed verification attempts has been
 * reached for an email+purpose.
 * <p>
 * The message is generic on purpose: it must not reveal whether the
 * recipient email address exists in the system. Usable with
 * {@code ResponseStatusException} or a controller-scoped {@code @ExceptionHandler}.
 */
public class VerificationCodeRateLimitedException extends RuntimeException {

    public VerificationCodeRateLimitedException() {
        super("Too many attempts. Please try again later.");
    }

    public VerificationCodeRateLimitedException(String message) {
        super(message);
    }
}
