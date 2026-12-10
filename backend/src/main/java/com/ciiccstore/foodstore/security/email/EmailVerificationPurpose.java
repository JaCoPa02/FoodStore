package com.ciiccstore.foodstore.security.email;

/**
 * The purpose for which an email verification code was issued. Codes are
 * scoped by (email, purpose) so a code issued for one purpose cannot be
 * reused for another.
 */
public enum EmailVerificationPurpose {

    REGISTRATION("Account registration — verifies a new sign-up email."),

    LOGIN("Login — verifies email ownership during sign-in."),

    GUEST_SYNC("Guest data sync — verifies email when merging guest data into an account."),

    EMAIL_CHANGE("Email change — verifies a new email address before it becomes the account email.");

    private final String description;

    EmailVerificationPurpose(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
