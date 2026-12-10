package com.ciiccstore.foodstore.customer;

import com.ciiccstore.foodstore.customer.dto.ChangeEmailRequest;
import com.ciiccstore.foodstore.customer.dto.ChangePasswordRequest;
import com.ciiccstore.foodstore.customer.dto.UpdateProfileRequest;
import com.ciiccstore.foodstore.customer.dto.VerifyEmailChangeRequest;
import com.ciiccstore.foodstore.security.SecurityAuditService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

    private final CustomerService customerService;
    private final UserAccountRepository userAccountRepository;
    private final SecurityAuditService auditService;

    public CustomerController(
            CustomerService customerService,
            UserAccountRepository userAccountRepository,
            SecurityAuditService auditService
    ) {
        this.customerService = customerService;
        this.userAccountRepository = userAccountRepository;
        this.auditService = auditService;
    }

    @GetMapping("/profile")
    public Map<String, Object> getProfile(Authentication authentication) {
        UserAccount account = userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        return Map.of(
                "id", account.getId(),
                "fullName", account.getFullName(),
                "email", account.getEmail(),
                "emailVerified", account.isEmailVerified(),
                "role", account.getRole().name(),
                "createdAt", account.getCreatedAt()
        );
    }

    @PutMapping("/profile")
    public Map<String, Object> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication authentication
    ) {
        UserAccount account = userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        account.setFullName(request.getFullName().trim());
        userAccountRepository.save(account);

        return Map.of(
                "id", account.getId(),
                "fullName", account.getFullName(),
                "email", account.getEmail(),
                "emailVerified", account.isEmailVerified(),
                "role", account.getRole().name(),
                "createdAt", account.getCreatedAt(),
                "message", "Profile updated successfully."
        );
    }

    @PutMapping("/security/password")
    public ResponseEntity<?> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication
    ) {
        UserAccount account = userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        customerService.changePassword(
                account.getId(),
                request.getCurrentPassword(),
                request.getNewPassword()
        );

        auditService.passwordChanged(account.getEmail());

        return ResponseEntity.ok(Map.of("message", "Password changed successfully."));
    }

    @PutMapping("/security/email")
    public ResponseEntity<?> requestEmailChange(
            @Valid @RequestBody ChangeEmailRequest request,
            Authentication authentication
    ) {
        UserAccount account = userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        String normalizedEmail = request.getNewEmail().trim().toLowerCase();

        customerService.changeEmail(
                account.getId(),
                normalizedEmail,
                request.getCurrentPassword()
        );

        auditService.emailChangeRequested(account.getEmail(), normalizedEmail);

        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(Map.of(
                        "message", "A verification code has been sent to your new email. Enter it to complete the email change.",
                        "requiresCode", true,
                        "email", normalizedEmail
                ));
    }

    @PostMapping("/security/email/verify")
    public ResponseEntity<?> verifyEmailChange(
            @Valid @RequestBody VerifyEmailChangeRequest request,
            Authentication authentication
    ) {
        UserAccount account = userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        String normalizedEmail = request.getNewEmail().trim().toLowerCase();

        customerService.verifyEmailChange(
                account.getId(),
                normalizedEmail,
                request.getCode()
        );

        auditService.emailChangeVerified(account.getEmail(), normalizedEmail);

        return ResponseEntity.ok(Map.of("message", "Email updated successfully."));
    }
}
