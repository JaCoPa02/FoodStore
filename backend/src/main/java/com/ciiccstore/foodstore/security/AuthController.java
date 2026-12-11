package com.ciiccstore.foodstore.security;

import com.ciiccstore.foodstore.customer.CustomerService;
import com.ciiccstore.foodstore.customer.EmailAlreadyExistsException;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.customer.dto.RegisterRequest;
import com.ciiccstore.foodstore.security.dto.AuthResponse;
import com.ciiccstore.foodstore.security.dto.LoginRequest;
import com.ciiccstore.foodstore.security.dto.ResendCodeRequest;
import com.ciiccstore.foodstore.security.dto.VerificationRequest;
import com.ciiccstore.foodstore.security.email.EmailVerificationPurpose;
import com.ciiccstore.foodstore.security.email.EmailVerificationService;
import com.ciiccstore.foodstore.security.email.VerificationCodeInvalidException;
import com.ciiccstore.foodstore.security.email.VerificationCodeRateLimitedException;
import com.ciiccstore.foodstore.security.TrustedBrowser;
import com.ciiccstore.foodstore.security.TrustedBrowserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.AuthenticationException;

import java.util.Map;
import java.util.Optional;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final CustomerService customerService;
    private final AuthService authService;
    private final UserAccountRepository userAccountRepository;
    private final SecurityContextRepository securityContextRepository;
    private final EmailVerificationService emailVerificationService;
    private final LoginAttemptService loginAttemptService;
    private final SecurityAuditService auditService;
    private final TrustedBrowserRepository trustedBrowserRepository;

    @Value("${app.auth.trust-browser-days:7}")
    private int trustBrowserDays;

    public AuthController(
            CustomerService customerService,
            AuthService authService,
            UserAccountRepository userAccountRepository,
            SecurityContextRepository securityContextRepository,
            EmailVerificationService emailVerificationService,
            LoginAttemptService loginAttemptService,
            SecurityAuditService auditService,
            TrustedBrowserRepository trustedBrowserRepository
    ) {
        this.customerService = customerService;
        this.authService = authService;
        this.userAccountRepository = userAccountRepository;
        this.securityContextRepository = securityContextRepository;
        this.emailVerificationService = emailVerificationService;
        this.loginAttemptService = loginAttemptService;
        this.auditService = auditService;
        this.trustedBrowserRepository = trustedBrowserRepository;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request
    ) {
        String email = request.getEmail().trim().toLowerCase();

        // Rate limit registrations per email: reject locked-out emails before
        // touching the customer store. The outcome is generic so no
        // information about whether the email exists leaks to the client.
        loginAttemptService.validateNotLocked(email);

        try {
            UserAccount account = customerService.registerCustomer(request);

            loginAttemptService.recordSuccess(email);
            auditService.accountRegistered(email);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(toAuthResponse(account));
        } catch (EmailAlreadyExistsException exists) {
            loginAttemptService.recordFailedAttempt(email);
            auditService.loginAttempt(email, false, "email already exists");
            throw exists;
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String email = request.getEmail().trim().toLowerCase();

        // Reject accounts locked out due to repeated failed attempts before
        // validating credentials. The response is generic, so it does not
        // reveal whether the email exists.
        try {
            loginAttemptService.validateNotLocked(email);
        } catch (AccountLockedException locked) {
            auditService.accountLocked(email);
            throw locked;
        }

        // Validate password — but do NOT establish session yet.
        // For verified accounts, we send an OTC code first (two-step login).
        try {
            authService.authenticate(email, request.getPassword());
        } catch (DisabledException disabled) {
            // The account exists but is disabled — email not verified yet.
            // Send a registration verification code.
            UserAccount account = userAccountRepository.findByEmailIgnoreCase(email).orElse(null);
            if (account != null && !account.isEmailVerified()) {
                emailVerificationService.initiateVerification(email, EmailVerificationPurpose.REGISTRATION);
                auditService.loginAttempt(email, false, "account not verified");
            }
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Please verify your email before signing in."));
        } catch (AuthenticationException failed) {
            // Wrong password or unknown account — count the failure so the
            // email can be locked out, then reply with the same generic
            // message either way (no email enumeration).
            loginAttemptService.recordFailedAttempt(email);
            auditService.loginAttempt(email, false, "invalid credentials");
            throw failed;
        }

        // Password correct — account is enabled and verified.
        // Reset any earlier failed attempts before the two-step login continues.
        loginAttemptService.recordSuccess(email);

        // Send an OTC login code instead of establishing the session immediately.
        UserAccount account = userAccountRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AuthenticationServiceException(
                        "Authenticated account could not be found."
                ));

        if (!account.isEmailVerified()) {
            emailVerificationService.initiateVerification(email, EmailVerificationPurpose.REGISTRATION);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Please verify your email before signing in."));
        }

        // If a valid trusted-browser record exists for this email + deviceId,
        // skip the OTC step and establish the session directly after password
        // validation. A different browser (different deviceId) or an expired
        // record still requires the full OTC flow.
        if (request.getDeviceId() != null && !request.getDeviceId().isBlank()) {
            Optional<TrustedBrowser> trusted =
                    trustedBrowserRepository.findByEmailAndDeviceId(email, request.getDeviceId());
            if (trusted.isPresent() && !trusted.get().isExpired()) {
                loginAttemptService.recordSuccess(email);
                auditService.loginAttempt(email, true, "trusted browser");
                return establishSession(account, httpRequest, httpResponse);
            }
        }

        // Two-step login: send OTC code, return "requires code" response.
        if (emailVerificationService.hasUsableCode(
                email,
                EmailVerificationPurpose.LOGIN
        ) && !emailVerificationService.canResend(
                email,
                EmailVerificationPurpose.LOGIN
        )) {
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(Map.of(
                        "message", "A verification code is already active. Enter the code sent to your email.",
                        "requiresCode", true,
                        "email", account.getEmail()
                ));
        }

        emailVerificationService.initiateVerification(
                email,
                EmailVerificationPurpose.LOGIN
        );

        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(Map.of(
                        "message", "A verification code has been sent to your email. Enter it to complete sign in.",
                        "requiresCode", true,
                        "email", account.getEmail()
                ));
    }

    @PostMapping("/verify-code")
    public ResponseEntity<?> verifyCode(
            @Valid @RequestBody VerificationRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String email = request.getEmail().trim().toLowerCase();

        // Rate limit verification attempts per email: reject locked-out
        // emails before validating the code.
        loginAttemptService.validateNotLocked(email);

        EmailVerificationPurpose purpose = request.getPurpose() != null
                ? EmailVerificationPurpose.valueOf(request.getPurpose())
                : EmailVerificationPurpose.REGISTRATION;

        try {
            emailVerificationService.verifyCode(email, purpose, request.getCode());
        } catch (VerificationCodeInvalidException | VerificationCodeRateLimitedException failed) {
                auditService.loginAttempt(email, false, "invalid verification code");
                throw failed;
                }

        // Code verified — clear earlier failures and record the event.
        loginAttemptService.recordSuccess(email);
        auditService.loginAttempt(
                email,
                true,
                purpose == EmailVerificationPurpose.LOGIN ? "otc verified" : "registration verified"
        );

        UserAccount account = userAccountRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found."
                ));

        if (purpose == EmailVerificationPurpose.LOGIN) {
            // OTC login: optionally create a trusted-browser record so the
            // next login from this browser can skip the OTC step.
            if (request.isTrustBrowser() && request.getDeviceId() != null
                    && !request.getDeviceId().isBlank()) {
                createOrUpdateTrustedBrowser(email, request.getDeviceId(), httpRequest);
            }

            return establishSession(account, httpRequest, httpResponse);
        }

        // REGISTRATION purpose: mark account as verified and enable it.
        account.setEnabled(true);
        account.setEmailVerified(true);
        userAccountRepository.save(account);

        // Invalidate any other unused codes so only the verified code counts.
        emailVerificationService.invalidateUnusedCodes(
                email,
                EmailVerificationPurpose.REGISTRATION
        );

        return ResponseEntity.ok(Map.of("message", "Email verified successfully. You can now sign in."));
    }

    @PostMapping("/resend-code")
    public ResponseEntity<?> resendCode(
            @Valid @RequestBody ResendCodeRequest request
    ) {
        String email = request.getEmail().trim().toLowerCase();

        // Determine the purpose to resend for (defaults to REGISTRATION for
        // backward compatibility) and validate it is a known purpose.
        EmailVerificationPurpose purpose;
        try {
            purpose = EmailVerificationPurpose.valueOf(
                    (request.getPurpose() == null || request.getPurpose().isBlank())
                            ? EmailVerificationPurpose.REGISTRATION.name()
                            : request.getPurpose().trim().toUpperCase()
            );
        } catch (IllegalArgumentException ex) {
            purpose = EmailVerificationPurpose.REGISTRATION;
        }

        // Rate limit resend requests per email: reject locked-out emails
        // before checking the cooldown.
        loginAttemptService.validateNotLocked(email);

        try {
            if (!emailVerificationService.canResend(email, purpose)) {
                throw new VerificationCodeRateLimitedException(
                        "Please wait before requesting another verification code."
                );
            }

            emailVerificationService.initiateVerification(email, purpose);

            loginAttemptService.recordSuccess(email);
            auditService.loginAttempt(email, true, "code resent");

            return ResponseEntity.ok(Map.of("message", "A new verification code has been sent."));
        } catch (VerificationCodeRateLimitedException limited) {
        auditService.loginAttempt(email, false, "resend rate limited");
        throw limited;
        }
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<?> handleAuthenticationException(
            AuthenticationException exception
    ) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("message", "Invalid email or password."));
    }

    @ExceptionHandler(EmailAlreadyExistsException.class)
    public ResponseEntity<?> handleEmailAlreadyExists(
            EmailAlreadyExistsException exception
    ) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", exception.getMessage()));
    }

    @ExceptionHandler(AccountLockedException.class)
    public ResponseEntity<?> handleAccountLocked(
            AccountLockedException exception
    ) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .body(Map.of("message", exception.getMessage()));
    }

    private AuthResponse toAuthResponse(UserAccount account) {
        return new AuthResponse(
                account.getId(),
                account.getFullName(),
                account.getEmail(),
                account.isEmailVerified(),
                account.getRole().name()
        );
    }

    /**
     * Establishes a Spring Security session for the given account and returns
     * the auth response.
     */
    private ResponseEntity<?> establishSession(
            UserAccount account,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        UserDetails userDetails = org.springframework.security.core.userdetails.User.builder()
                .username(account.getEmail())
                .password(account.getPassword())
                .roles(account.getRole().name())
                .build();

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        userDetails,
                        null,
                        userDetails.getAuthorities()
                )
        );
        SecurityContextHolder.setContext(context);

        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        return ResponseEntity.ok(toAuthResponse(account));
    }

    /**
     * Creates or updates a trusted-browser record valid for the configured
     * trust window, scoped to this email + deviceId.
     */
    private void createOrUpdateTrustedBrowser(
            String email, String deviceId, HttpServletRequest httpRequest
    ) {
        TrustedBrowser existing = trustedBrowserRepository.findByEmailAndDeviceId(email, deviceId)
                .orElse(null);

        String userAgent = httpRequest.getHeader("User-Agent");
        String ipAddress = httpRequest.getRemoteAddr();

        if (existing != null) {
            existing.setExpiresAt(LocalDateTime.now().plusDays(trustBrowserDays));
            existing.setUserAgent(userAgent != null ? userAgent : existing.getUserAgent());
            existing.setIpAddress(ipAddress);
            trustedBrowserRepository.save(existing);
        } else {
            TrustedBrowser trust = new TrustedBrowser(
                    email, deviceId, userAgent, ipAddress, trustBrowserDays
            );
            trustedBrowserRepository.save(trust);
        }
    }
}
