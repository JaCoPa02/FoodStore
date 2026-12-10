package com.ciiccstore.foodstore.security.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class LoginRequest {

    @NotBlank(message = "Email is required.")
    @Email(message = "Please provide a valid email address.")
    @Size(max = 150, message = "Email must not exceed 150 characters.")
    private String email;

    @NotBlank(message = "Password is required.")
    @Size(max = 72, message = "Password must not exceed 72 characters.")
    private String password;

    /**
     * When true, the caller asks to trust this browser/device for the
     * configured trust window (7 days). On the verify-code step a
     * TrustedBrowser record is created; on the login step a valid existing
     * record skips the OTC step entirely.
     */
    private boolean trustBrowser;

    /**
     * Client-generated device/browser identifier persisted in localStorage.
     * Used together with the email to scope a trust record to a specific
     * browser/device.
     */
    private String deviceId;

    public LoginRequest() {
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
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