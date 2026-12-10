package com.ciiccstore.foodstore.security;

import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.security.dto.AuthResponse;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthMeController {

    private final UserAccountRepository userAccountRepository;

    public AuthMeController(UserAccountRepository userAccountRepository) {
        this.userAccountRepository = userAccountRepository;
    }

    @GetMapping("/me")
    public AuthResponse getCurrentAccount(Authentication authentication) {

        UserAccount account = userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found."
                ));

        return new AuthResponse(
                account.getId(),
                account.getFullName(),
                account.getEmail(),
                account.isEmailVerified(),
                account.getRole().name()
        );
    }
}