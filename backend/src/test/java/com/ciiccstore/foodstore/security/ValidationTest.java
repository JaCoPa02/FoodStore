package com.ciiccstore.foodstore.security;

import com.ciiccstore.foodstore.customer.UserAccountRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import jakarta.servlet.Filter;
import jakarta.servlet.http.Cookie;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Validation tests: invalid request bodies return 400 with field errors.
 * <p>
 * Covers {@link com.ciiccstore.foodstore.customer.dto.RegisterRequest}
 * (/api/auth/register), {@link
 * com.ciiccstore.foodstore.customer.dto.ChangePasswordRequest}
 * (/api/customer/security/password) and {@link
 * com.ciiccstore.foodstore.customer.dto.ChangeEmailRequest}
 * (/api/customer/security/email).
 * <p>
 * CSRF tokens are obtained from a preceding GET response's {@code XSRF-TOKEN}
 * cookie and sent back as the {@code X-XSRF-TOKEN} header.
 * <p>
 * The authenticated endpoints require a CUSTOMER session: each test registers
 * an account, verifies the registration code, logs in with the OTC code and
 * replays the session established by verification. {@link
 * com.ciiccstore.foodstore.security.email.EmailVerificationService} is
 * replaced with a mock by {@link SecurityTestConfig}, so code {@code 123456}
 * is accepted for every purpose and no real emails are sent. Tests use
 * dedicated email addresses because {@link
 * com.ciiccstore.foodstore.security.LoginAttemptService} keeps its in-memory
 * lock-out state between tests in the same JVM.
 */
@SpringBootTest
@ActiveProfiles("test")
class ValidationTest {

    private static final String CODE = "123456";
    private static final String PASSWORD = "Password123";
    private static final String NEW_PASSWORD = "NewPassword123";

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    private MockMvc mockMvc;

    /** Session established by the OTC login verification, replayed on authenticated requests. */
    private MockHttpSession session;

    @BeforeEach
    void setUp() {
        userAccountRepository.deleteAll();
        session = null;
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilter(springSecurityFilterChain)
                .build();
    }

    /* ---------- register (public) ---------- */

    @Test
    void registerRejectsBlankEmail() throws Exception {
        csrfPost("/api/auth/register",
                "{\"fullName\":\"Alice\",\"email\":\"\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed."))
                .andExpect(jsonPath("$.errors.email").value("Email is required."));
    }

    @Test
    void registerRejectsInvalidEmail() throws Exception {
        csrfPost("/api/auth/register",
                "{\"fullName\":\"Alice\",\"email\":\"not-an-email\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("Please provide a valid email address."));
    }

    @Test
    void registerRejectsShortPassword() throws Exception {
        csrfPost("/api/auth/register",
                "{\"fullName\":\"Alice\",\"email\":\"alice@example.com\",\"password\":\"short\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").value("Password must be between 8 and 72 characters."));
    }

    /* ---------- change password (authenticated) ---------- */

    @Test
    void changePasswordRejectsBlankCurrentPassword() throws Exception {
        String email = "cp-blank-current@example.com";
        registerAndVerifyAccount(email);
        loginAndVerifyOtp(email);

        csrfPut("/api/customer/security/password",
                "{\"currentPassword\":\"\",\"newPassword\":\"" + NEW_PASSWORD + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed."))
                .andExpect(jsonPath("$.errors.currentPassword").value("Current password is required."));
    }

    @Test
    void changePasswordRejectsShortNewPassword() throws Exception {
        String email = "cp-short-new@example.com";
        registerAndVerifyAccount(email);
        loginAndVerifyOtp(email);

        csrfPut("/api/customer/security/password",
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"weak\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newPassword").value("New password must be between 8 and 72 characters."));
    }

    @Test
    void changePasswordRejectsBlankNewPassword() throws Exception {
        String email = "cp-blank-new@example.com";
        registerAndVerifyAccount(email);
        loginAndVerifyOtp(email);

        csrfPut("/api/customer/security/password",
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"\"}")
                .andExpect(status().isBadRequest())
                // Both @NotBlank and @Size fire on a blank new password; the
                // error map keeps the last constraint violation for the field.
                .andExpect(jsonPath("$.errors.newPassword").value("New password must be between 8 and 72 characters."));
    }

    /* ---------- change email (authenticated) ---------- */

    @Test
    void changeEmailRejectsBlankCurrentPassword() throws Exception {
        String email = "ce-blank-current@example.com";
        String newEmail = "ce-blank-current-updated@example.com";
        registerAndVerifyAccount(email);
        loginAndVerifyOtp(email);

        csrfPut("/api/customer/security/email",
                "{\"currentPassword\":\"\",\"newEmail\":\"" + newEmail + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.currentPassword").value("Current password is required."));
    }

    @Test
    void changeEmailRejectsInvalidNewEmail() throws Exception {
        String email = "ce-invalid@example.com";
        registerAndVerifyAccount(email);
        loginAndVerifyOtp(email);

        csrfPut("/api/customer/security/email",
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newEmail\":\"not-an-email\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newEmail").value("Please provide a valid email address."));
    }

    @Test
    void changeEmailRejectsBlankNewEmail() throws Exception {
        String email = "ce-blank-new@example.com";
        registerAndVerifyAccount(email);
        loginAndVerifyOtp(email);

        csrfPut("/api/customer/security/email",
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newEmail\":\"\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newEmail").value("New email is required."));
    }

    /* ---------- helpers ---------- */

    /**
     * Returns a fresh CSRF token from the {@code XSRF-TOKEN} cookie set by a
     * GET response.
     */
    private String csrfToken() throws Exception {
        return java.util.Arrays.stream(mockMvc.perform(get("/api/products"))
                .andReturn()
                .getResponse()
                .getCookies())
                .filter(cookie -> "XSRF-TOKEN".equals(cookie.getName()))
                .findFirst()
                .map(Cookie::getValue)
                .orElseThrow(() -> new IllegalStateException("No XSRF-TOKEN cookie"));
    }

    /**
     * Performs a JSON POST with a fresh CSRF token (sent as cookie and
     * {@code X-XSRF-TOKEN} header) and the current session, if any.
     */
    private ResultActions csrfPost(String uri, String body) throws Exception {
        return csrfPost(uri, body, session);
    }

    private ResultActions csrfPost(String uri, String body, MockHttpSession httpSession) throws Exception {
        String token = csrfToken();
        org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder builder =
                post(uri)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body)
                        .cookie(new Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token);
        if (httpSession != null) {
            builder.session(httpSession);
        }
        return mockMvc.perform(builder);
    }

    /**
     * Performs a JSON PUT with a fresh CSRF token and the current session.
     */
    private ResultActions csrfPut(String uri, String body) throws Exception {
        return csrfPut(uri, body, session);
    }

    private ResultActions csrfPut(String uri, String body, MockHttpSession httpSession) throws Exception {
        String token = csrfToken();
        org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder builder =
                put(uri)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body)
                        .cookie(new Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token);
        if (httpSession != null) {
            builder.session(httpSession);
        }
        return mockMvc.perform(builder);
    }

    /**
     * Registers an account and completes the REGISTRATION verification so it is
     * enabled and email-verified.
     */
    private void registerAndVerifyAccount(String email) throws Exception {
        csrfPost("/api/auth/register",
                "{\"fullName\":\"User\",\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isCreated());

        csrfPost("/api/auth/verify-code",
                "{\"email\":\"" + email + "\",\"code\":\"" + CODE + "\",\"purpose\":\"REGISTRATION\"}")
                .andExpect(status().isOk());
    }

    /**
     * Logs in with OTC (returns 202 requiresCode), then verifies the LOGIN code,
     * capturing the session established by the controller.
     */
    private void loginAndVerifyOtp(String email) throws Exception {
        csrfPost("/api/auth/login",
                "{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isAccepted());

        MvcResult result = csrfPost("/api/auth/verify-code",
                "{\"email\":\"" + email + "\",\"code\":\"" + CODE + "\",\"purpose\":\"LOGIN\"}")
                .andExpect(status().isOk())
                .andReturn();
        session = (MockHttpSession) result.getRequest().getSession();
    }
}
