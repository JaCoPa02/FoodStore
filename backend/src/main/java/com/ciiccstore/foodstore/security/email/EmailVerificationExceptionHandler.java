package com.ciiccstore.foodstore.security.email;

import com.ciiccstore.foodstore.guest.service.SyncVerificationRequiredException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

/**
 * Maps email verification exceptions to generic HTTP error responses.
 * <p>
 * All messages are intentionally generic so no email address or code
 * validity information leaks to the client (prevents email enumeration).
 */
@RestControllerAdvice
public class EmailVerificationExceptionHandler {

    private final EmailVerificationService emailVerificationService;

    @Autowired
    public EmailVerificationExceptionHandler(EmailVerificationService emailVerificationService) {
        this.emailVerificationService = emailVerificationService;
    }

    @ExceptionHandler(VerificationCodeExpiredException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse handleExpired(VerificationCodeExpiredException ex) {
        return new ErrorResponse("The verification code is invalid or has expired.");
    }

    @ExceptionHandler(VerificationCodeInvalidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse handleInvalid(VerificationCodeInvalidException ex) {
        return new ErrorResponse("The verification code is invalid or has expired.");
    }

    @ExceptionHandler(VerificationCodeAlreadyUsedException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse handleAlreadyUsed(VerificationCodeAlreadyUsedException ex) {
        return new ErrorResponse("This verification code has already been used.");
    }

    @ExceptionHandler(VerificationCodeRateLimitedException.class)
    @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    public ErrorResponse handleRateLimited(VerificationCodeRateLimitedException ex) {
        return new ErrorResponse("Too many verification attempts. Please request a new code.");
    }

    /**
     * Handles guest data sync verification required. Sends a GUEST_SYNC
     * verification code to the customer's email and returns 202 ACCEPTED
     * so the frontend can prompt the user to enter the code.
     */
    @ExceptionHandler(SyncVerificationRequiredException.class)
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Map<String, Object> handleSyncVerificationRequired(
            SyncVerificationRequiredException exception
    ) {
        String email = exception.getEmail();

        // Send a guest-sync verification code to the customer's email.
        emailVerificationService.initiateVerification(email, EmailVerificationPurpose.GUEST_SYNC);

        return Map.of(
                "message", "A verification code has been sent to your email. Enter it to complete guest data sync.",
                "requiresCode", true,
                "email", email
        );
    }

    public record ErrorResponse(String message) {
    }
}
