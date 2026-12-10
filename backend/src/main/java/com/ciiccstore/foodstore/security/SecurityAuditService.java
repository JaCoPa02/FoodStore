package com.ciiccstore.foodstore.security;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Records security-relevant events for audit purposes.
 * <p>
 * Events are logged with a consistent, structured format so they can be
 * consumed by log aggregation and alerting systems. No sensitive data
 * (passwords, verification codes, etc.) is ever recorded.
 */
@Service
public class SecurityAuditService {

    public void loginAttempt(
            String email,
            boolean success,
            String reason
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT login_attempt email=%s success=%b reason=%s%n",
                LocalDateTime.now(),
                redact(email),
                success,
                reason
        );
    }

    public void passwordChanged(
            String email
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT password_changed email=%s%n",
                LocalDateTime.now(),
                redact(email)
        );
    }

    public void emailChangeRequested(
            String email,
            String newEmail
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT email_change_requested email=%s new_email=%s%n",
                LocalDateTime.now(),
                redact(email),
                redact(newEmail)
        );
    }

    public void emailChangeVerified(
            String email,
            String newEmail
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT email_change_verified email=%s new_email=%s%n",
                LocalDateTime.now(),
                redact(email),
                redact(newEmail)
        );
    }

    public void accountRegistered(
            String email
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT account_registered email=%s%n",
                LocalDateTime.now(),
                redact(email)
        );
    }

    public void orderConfirmed(
            String staffEmail,
            String orderCode
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT order_confirmed staff=%s order_code=%s%n",
                LocalDateTime.now(),
                redact(staffEmail),
                orderCode
        );
    }

    public void preparationStarted(
            String chefEmail,
            String orderCode
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT preparation_started chef=%s order_code=%s%n",
                LocalDateTime.now(),
                redact(chefEmail),
                orderCode
        );
    }

    public void orderReady(
            String chefEmail,
            String orderCode
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT order_ready chef=%s order_code=%s%n",
                LocalDateTime.now(),
                redact(chefEmail),
                orderCode
        );
    }

    public void orderCancelled(
            String staffEmail,
            String orderCode,
            String reason
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT order_cancelled staff=%s order_code=%s reason=%s%n",
                LocalDateTime.now(),
                redact(staffEmail),
                orderCode,
                reason
        );
    }

    public void pickupVerified(
            String customerEmail,
            String orderCode
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT pickup_verified customer=%s order_code=%s%n",
                LocalDateTime.now(),
                redact(customerEmail),
                orderCode
        );
    }

    public void accountLocked(
            String email
    ) {
        System.out.printf(
                "[%s] SECURITY_AUDIT account_locked email=%s%n",
                LocalDateTime.now(),
                redact(email)
        );
    }

    private String redact(String value) {
        if (value == null) {
            return "null";
        }
        int at = value.indexOf('@');
        if (at <= 0) {
            return "***";
        }
        return value.substring(0, 1) + "***@" + value.substring(at + 1);
    }
}
