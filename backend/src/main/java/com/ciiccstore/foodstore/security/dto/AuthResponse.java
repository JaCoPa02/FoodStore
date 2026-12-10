package com.ciiccstore.foodstore.security.dto;

public class AuthResponse {

    private Long id;
    private String fullName;
    private String email;
    private Boolean emailVerified;
    private String role;

    public AuthResponse() {
    }

    public AuthResponse(Long id, String fullName, String email, Boolean emailVerified, String role) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.emailVerified = emailVerified;
        this.role = role;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public Boolean getEmailVerified() {
        return emailVerified;
    }

    public String getRole() {
        return role;
    }
}