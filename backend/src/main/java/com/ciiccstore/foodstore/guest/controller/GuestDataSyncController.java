package com.ciiccstore.foodstore.guest.controller;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.guest.dto.GuestDataStatusResponse;
import com.ciiccstore.foodstore.guest.dto.GuestDataSyncRequest;
import com.ciiccstore.foodstore.guest.dto.GuestDataSyncResponse;
import com.ciiccstore.foodstore.guest.service.GuestDataSyncService;
import com.ciiccstore.foodstore.guest.service.GuestSessionService;
import com.ciiccstore.foodstore.guest.service.SyncVerificationRequiredException;
import com.ciiccstore.foodstore.security.email.EmailVerificationPurpose;
import com.ciiccstore.foodstore.security.email.EmailVerificationService;

import jakarta.validation.Valid;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/guest-session")
public class GuestDataSyncController {

    private final GuestDataSyncService guestDataSyncService;
    private final UserAccountRepository userAccountRepository;
    private final EmailVerificationService emailVerificationService;

    public GuestDataSyncController(
            GuestDataSyncService guestDataSyncService,
            UserAccountRepository userAccountRepository,
            EmailVerificationService emailVerificationService
    ) {
        this.guestDataSyncService = guestDataSyncService;
        this.userAccountRepository = userAccountRepository;
        this.emailVerificationService = emailVerificationService;
    }

    @GetMapping("/status")
    public ResponseEntity<GuestDataStatusResponse> checkGuestDataStatus(
            @RequestParam String guestSessionId,

            @CookieValue(
                    name = GuestSessionService.COOKIE_NAME,
                    required = false
            )
            String cookieValue,

            Authentication authentication
    ) {
        UserAccount customer = getAuthenticatedCustomer(authentication);

        GuestDataStatusResponse response =
                guestDataSyncService.checkData(
                        guestSessionId,
                        cookieValue,
                        customer
                );

        return ResponseEntity.ok(response);
    }

    @PostMapping("/sync")
    public ResponseEntity<GuestDataSyncResponse> synchronizeGuestData(
            @Valid @RequestBody GuestDataSyncRequest request,

            @CookieValue(
                    name = GuestSessionService.COOKIE_NAME,
                    required = false
            )
            String cookieValue,

            Authentication authentication
    ) {
        UserAccount customer = getAuthenticatedCustomer(authentication);

        GuestDataSyncResponse response =
                guestDataSyncService.synchronize(
                        request.guestSessionId(),
                        cookieValue,
                        customer,
                        request.cartChoice()
                );

        return ResponseEntity.ok(response);
    }

    @ExceptionHandler(SyncVerificationRequiredException.class)
    public ResponseEntity<?> handleSyncVerificationRequired(
            SyncVerificationRequiredException exception
    ) {
        String email = exception.getEmail();

        // Send a guest-sync verification code to the customer's email.
        emailVerificationService.initiateVerification(
                email, EmailVerificationPurpose.GUEST_SYNC
        );

        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(Map.of(
                        "message", "A verification code has been sent to your email. Enter it to complete guest data sync.",
                        "requiresCode", true,
                        "email", email
                ));
    }

    private UserAccount getAuthenticatedCustomer(
            Authentication authentication
    ) {
        boolean isAuthenticated =
                authentication != null
                        && authentication.isAuthenticated()
                        && !(authentication instanceof AnonymousAuthenticationToken);

        if (!isAuthenticated) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please sign in before accessing guest data."
            );
        }

        UserAccount customer = userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated account not found."
                ));

        if (customer.getRole() != AccountRole.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customer accounts can synchronize guest data."
            );
        }

        return customer;
    }
}