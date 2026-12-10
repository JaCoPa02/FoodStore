package com.ciiccstore.foodstore.security.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import com.ciiccstore.foodstore.security.email.EmailVerificationPurpose;
import com.ciiccstore.foodstore.security.validation.EnumValue;

/**
 * Request to verify an email verification code (e.g. after registration or OTC login).
 */
public class VerificationRequest {

    @NotBlank(message = "Email is required.")
    @Email(message = "Please provide a valid email address.")
    @Size(max = 150, message = "Email must not exceed 150 characters.")
    private String email;

    @NotBlank(message = "Verification code is required.")
    @Size(min = 6, max = 6, message = "Verification code must be 6 digits.")
    private String code;

    /**
     * Verification purpose — REGISTRATION or LOGIN. Defaults to REGISTRATION.
     */
    @NotBlank(message = "Purpose is required.")
    @EnumValue(enumClass = EmailVerificationPurpose.class, message = "Invalid verification purpose.")
    private String purpose;

    /**
     * When true, the caller asks to trust this browser/device for the
     * configured trust window (7 days). A TrustedBrowser record is created
     * after successful code verification so subsequent logins from the same
     * browser skip the OTC step.
     */
    private boolean trustBrowser;

    /**
     * Client-generated device/browser identifier persisted in localStorage.
     */
    private String deviceId;

    public VerificationRequest() {
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }

    public boolean isTrustBrowser() {
        return trustBrowser;
    }

    public void setTrustBrowser(boolean trustBrowser) {
        this.trustBrowser = trustBrowser;
    }

    public String getDeviceId() {
        return deviceId;
    }

    public void setDeviceId(String deviceId) {
        this.deviceId = deviceId;
    }
}
