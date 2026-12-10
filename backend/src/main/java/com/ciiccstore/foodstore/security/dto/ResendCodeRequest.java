package com.ciiccstore.foodstore.security.dto;

import com.ciiccstore.foodstore.security.email.EmailVerificationPurpose;
import com.ciiccstore.foodstore.security.validation.EnumValue;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request to resend an email verification code.
 * <p>
 * The email address and the verification purpose are needed so a new code is
 * issued for the same purpose the customer is verifying (registration or
 * login). This keeps resend codes scoped to the correct purpose instead of
 * always defaulting to REGISTRATION.
 */
public class ResendCodeRequest {

    @NotBlank(message = "Email is required.")
    @Email(message = "Please provide a valid email address.")
    @Size(max = 150, message = "Email must not exceed 150 characters.")
    private String email;

    /**
     * Verification purpose — REGISTRATION or LOGIN. Defaults to REGISTRATION.
     */
    @NotBlank(message = "Purpose is required.")
    @EnumValue(enumClass = EmailVerificationPurpose.class, message = "Invalid verification purpose.")
    private String purpose = EmailVerificationPurpose.REGISTRATION.name();

    public ResendCodeRequest() {
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }
}
