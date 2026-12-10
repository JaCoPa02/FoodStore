package com.ciiccstore.foodstore.security.email;

/**
 * Abstraction for email delivery so the provider can be swapped (e.g. SMTP in
 * dev, a transactional email service in production) without touching the
 * verification business logic.
 */
public interface EmailService {

    /**
     * Sends a verification email.
     *
     * @param to      recipient email address
     * @param subject email subject line
     * @param text    plain-text email body
     */
    void sendVerificationCode(String to, String subject, String text);
}
