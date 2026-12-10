package com.ciiccstore.foodstore.customer;

import com.ciiccstore.foodstore.customer.dto.RegisterRequest;
import com.ciiccstore.foodstore.security.email.EmailVerificationPurpose;
import com.ciiccstore.foodstore.security.email.EmailVerificationService;
import com.ciiccstore.foodstore.security.SecurityAuditService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CustomerService {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailVerificationService emailVerificationService;
    private final SecurityAuditService auditService;

    public CustomerService(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            EmailVerificationService emailVerificationService,
            SecurityAuditService auditService
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailVerificationService = emailVerificationService;
        this.auditService = auditService;
    }

    @Transactional
    public UserAccount registerCustomer(RegisterRequest request) {

        String fullName = request.getFullName().trim();
        String email = request.getEmail().trim().toLowerCase();

        UserAccount existing = userAccountRepository.findByEmailIgnoreCase(email).orElse(null);

        if (existing != null) {
            if (existing.isEmailVerified()) {
                throw new EmailAlreadyExistsException(
                        "An account with this email already exists."
                );
            }

            // Account exists but email is not verified yet (e.g. deleted
            // registration, or user never completed verification). Re-use it:
            // update details, re-enable, and send a fresh verification code.
            existing.setFullName(fullName);
            existing.setPassword(passwordEncoder.encode(request.getPassword()));
            existing.setEnabled(false);
            existing.setEmailVerified(false);

            UserAccount saved = userAccountRepository.save(existing);

            emailVerificationService.initiateVerification(email, EmailVerificationPurpose.REGISTRATION);

            auditService.accountRegistered(email);

            return saved;
        }

        UserAccount account = new UserAccount();

        account.setFullName(fullName);
        account.setEmail(email);
        account.setPassword(passwordEncoder.encode(request.getPassword()));

        // Public registration can only create CUSTOMER accounts.
        account.setRole(AccountRole.CUSTOMER);

        // New accounts must verify their email before they can sign in.
        account.setEnabled(false);
        account.setEmailVerified(false);

        UserAccount newSaved = userAccountRepository.save(account);

        emailVerificationService.initiateVerification(email, EmailVerificationPurpose.REGISTRATION);

        auditService.accountRegistered(email);

        return newSaved;
    }

    // =========================================
    // SECURITY: CHANGE PASSWORD
    // =========================================

    @Transactional
    public UserAccount changePassword(
            Long customerId,
            String currentPassword,
            String newPassword
    ) {
        UserAccount account = userAccountRepository
                .findById(customerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        if (!passwordEncoder.matches(currentPassword, account.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Current password is incorrect."
            );
        }

        if (newPassword == null || newPassword.length() < 8) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password must be at least 8 characters."
            );
        }

        account.setPassword(passwordEncoder.encode(newPassword));
        UserAccount saved = userAccountRepository.save(account);
        auditService.passwordChanged(account.getEmail());
        return saved;
    }

    // =========================================
    // SECURITY: CHANGE EMAIL
    // =========================================

    @Transactional
    public void changeEmail(
            Long customerId,
            String newEmail,
            String currentPassword
    ) {
        UserAccount account = userAccountRepository
                .findById(customerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        if (!passwordEncoder.matches(currentPassword, account.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Current password is incorrect."
            );
        }

        String normalizedEmail = newEmail.trim().toLowerCase();

        if (userAccountRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            UserAccount existing = userAccountRepository
                    .findByEmailIgnoreCase(normalizedEmail)
                    .orElse(null);
            if (existing != null && !existing.getId().equals(customerId)) {
                throw new EmailAlreadyExistsException(
                        "An account with this email already exists."
                );
            }
        }

        // Send a verification code to the new email (EMAIL_CHANGE purpose).
        emailVerificationService.initiateVerification(
                normalizedEmail,
                EmailVerificationPurpose.EMAIL_CHANGE
        );
        auditService.emailChangeRequested(account.getEmail(), normalizedEmail);
    }

    @Transactional
    public UserAccount verifyEmailChange(
            Long customerId,
            String newEmail,
            String code
    ) {
        UserAccount account = userAccountRepository
                .findById(customerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        String normalizedEmail = newEmail.trim().toLowerCase();

        String oldEmail = account.getEmail();

        emailVerificationService.verifyCode(
                normalizedEmail,
                EmailVerificationPurpose.EMAIL_CHANGE,
                code
        );

        account.setEmail(normalizedEmail);
        account.setEmailVerified(true);
        UserAccount saved = userAccountRepository.save(account);
        auditService.emailChangeVerified(oldEmail, normalizedEmail);
        return saved;
    }
}