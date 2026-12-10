package com.ciiccstore.foodstore.admin;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.admin.dto.AdminAccountRequest;
import com.ciiccstore.foodstore.admin.dto.AdminAccountResponse;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminService(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<AdminAccountResponse> listAccounts() {
        return userAccountRepository.findAll().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AdminAccountResponse getAccount(Long id) {
        UserAccount account = userAccountRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found."
                ));
        return toResponse(account);
    }

    @Transactional
    public AdminAccountResponse createAccount(AdminAccountRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        if (userAccountRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "An account with this email already exists."
            );
        }

        AccountRole role = parseRole(request.getRole());

        // Admin account creation can only create STAFF or CHEF — never ADMIN.
        // Public registration can only create CUSTOMER.
        if (role == AccountRole.ADMIN || role == AccountRole.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Admin account creation only supports STAFF or CHEF roles."
            );
        }

        UserAccount account = new UserAccount();
        account.setFullName(request.getFullName().trim());
        account.setEmail(email);
        account.setPassword(passwordEncoder.encode(request.getPassword()));
        account.setRole(role);
        account.setEnabled(true);
        account.setEmailVerified(true); // Admin-created accounts are pre-verified

        UserAccount saved = userAccountRepository.save(account);

        return toResponse(saved);
    }

    @Transactional
    public AdminAccountResponse updateAccount(Long id, AdminAccountRequest request) {
        UserAccount account = userAccountRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found."
                ));

        String email = request.getEmail().trim().toLowerCase();

        if (userAccountRepository.existsByEmailIgnoreCase(email)) {
            UserAccount existing = userAccountRepository
                    .findByEmailIgnoreCase(email).orElse(null);
            if (existing != null && !existing.getId().equals(id)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "An account with this email already exists."
                );
            }
        }

        AccountRole role = parseRole(request.getRole());

        // Prevent escalating to ADMIN via this endpoint.
        if (role == AccountRole.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The ADMIN role cannot be assigned via this endpoint."
            );
        }

        account.setFullName(request.getFullName().trim());
        account.setEmail(email);
        account.setRole(role);
        account.setEnabled(request.isEnabled());

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            account.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        UserAccount saved = userAccountRepository.save(account);

        return toResponse(saved);
    }

    @Transactional
    public void deactivateAccount(Long id) {
        UserAccount account = userAccountRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found."
                ));

        // Prevent deactivating the last ADMIN.
        if (account.getRole() == AccountRole.ADMIN) {
            long adminCount = userAccountRepository.findAll().stream()
                    .filter(a -> a.getRole() == AccountRole.ADMIN)
                    .count();
            if (adminCount <= 1) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cannot deactivate the last ADMIN account."
                );
            }
        }

        account.setEnabled(false);
        userAccountRepository.save(account);
    }

    // ========================================================================
    // PRIVATE HELPERS
    // ========================================================================

    private AccountRole parseRole(String role) {
        if (role == null || role.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Role is required."
            );
        }
        try {
            return AccountRole.valueOf(role.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid role: " + role
            );
        }
    }

    private AdminAccountResponse toResponse(UserAccount account) {
        return new AdminAccountResponse(
                account.getId(),
                account.getFullName(),
                account.getEmail(),
                account.getRole().name(),
                account.isEnabled(),
                account.getCreatedAt() != null
                        ? account.getCreatedAt().toString()
                        : null
        );
    }
}
