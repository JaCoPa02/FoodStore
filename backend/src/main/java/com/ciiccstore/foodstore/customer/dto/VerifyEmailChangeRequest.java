package com.ciiccstore.foodstore.customer.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class VerifyEmailChangeRequest {

    @NotBlank(message = "New email is required.")
    @Email(message = "Please provide a valid email address.")
    @Size(max = 150, message = "Email must not exceed 150 characters.")
    private String newEmail;

    @NotBlank(message = "Verification code is required.")
    @Size(min = 6, max = 6, message = "Verification code must be 6 digits.")
    private String code;

    public VerifyEmailChangeRequest() {
    }

    public String getNewEmail() {
        return newEmail;
    }

    public void setNewEmail(String newEmail) {
        this.newEmail = newEmail;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }
}
