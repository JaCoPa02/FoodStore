package com.ciiccstore.foodstore.security;

import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.order.OrderRepository;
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

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end authentication flow test: register -> verify registration code ->
 * login with OTC -> verify OTC code (session established) -> /api/auth/me ->
 * change password -> change email -> verify email change.
 * <p>
 * CSRF tokens are obtained from a preceding GET response's {@code XSRF-TOKEN}
 * cookie (set by {@code CookieCsrfTokenRepository}) and sent back as both the
 * {@code Cookie} header and the {@code X-XSRF-TOKEN} header, just as a browser
 * would. The session established by OTC login verification is captured and
 * replayed on subsequent authenticated requests.
 * <p>
 * {@link EmailVerificationService} is replaced with a mock by
 * {@link SecurityTestConfig}, so code {@code 123456} is accepted for every
 * purpose and no real emails are sent.
 * <p>
 * Tests use dedicated email addresses because {@link
 * com.ciiccstore.foodstore.security.LoginAttemptService} keeps its in-memory
 * lock-out state between tests in the same JVM.
 */
@SpringBootTest
@ActiveProfiles("test")
class AuthenticationFlowTest {

    private static final String CODE = "123456";
    private static final String PASSWORD = "Password123";
    private static final String NEW_PASSWORD = "NewPassword123";

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    private MockMvc mockMvc;

    /** Session established by the OTC login verification, replayed on authenticated requests. */
    private MockHttpSession session;

    @BeforeEach
    void setUp() {
        // Orders may reference accounts (left over from other test classes),
        // so delete orders before accounts.
        orderRepository.deleteAll();
        userAccountRepository.deleteAll();
        session = null;
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilter(springSecurityFilterChain)
                .build();
    }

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
        assertNotNull(session);
    }

    @Test
    void fullAuthenticationFlow() throws Exception {
        String email = "flow-user@example.com";
        String newEmail = "flow-user-updated@example.com";

        // 1. Register.
        registerAndVerifyAccount(email);

        // 2. Login with OTC: step 1 returns 202 requiresCode.
        csrfPost("/api/auth/login",
                "{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isAccepted());

        // 3. Verify the OTC code: session is established.
        MvcResult loginVerify = csrfPost("/api/auth/verify-code",
                "{\"email\":\"" + email + "\",\"code\":\"" + CODE + "\",\"purpose\":\"LOGIN\"}")
                .andExpect(status().isOk())
                .andReturn();
        session = (MockHttpSession) loginVerify.getRequest().getSession();
        assertNotNull(session);

        // 4. /api/auth/me returns the authenticated account.
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.emailVerified").value(true))
                .andExpect(jsonPath("$.role").value("CUSTOMER"));

        // 5. Change password.
        csrfPut("/api/customer/security/password",
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"" + NEW_PASSWORD + "\"}")
                .andExpect(status().isOk());

        // 6. Request email change: 202 requiresCode.
        csrfPut("/api/customer/security/email",
                "{\"currentPassword\":\"" + NEW_PASSWORD + "\",\"newEmail\":\"" + newEmail + "\"}")
                .andExpect(status().isAccepted());

        // 7. Verify the email change code.
        csrfPost("/api/customer/security/email/verify",
                "{\"newEmail\":\"" + newEmail + "\",\"code\":\"" + CODE + "\"}")
                .andExpect(status().isOk());
    }

    @Test
    void changePasswordRejectsWrongCurrentPassword() throws Exception {
        String email = "pw-wrong@example.com";
        registerAndVerifyAccount(email);
        loginAndVerifyOtp(email);

        csrfPut("/api/customer/security/password",
                "{\"currentPassword\":\"wrongpassword\",\"newPassword\":\"" + NEW_PASSWORD + "\"}")
                // Wrong current password is rejected with 400 (ResponseStatusException
                // is now mapped to its declared status by GlobalExceptionHandler).
                .andExpect(status().isBadRequest());
    }

    @Test
    void changeEmailRejectsWrongCurrentPassword() throws Exception {
        String email = "email-wrong@example.com";
        String newEmail = "email-wrong-updated@example.com";
        registerAndVerifyAccount(email);
        loginAndVerifyOtp(email);

        csrfPut("/api/customer/security/email",
                "{\"currentPassword\":\"wrongpassword\",\"newEmail\":\"" + newEmail + "\"}")
                // Wrong current password is rejected with 400 (ResponseStatusException
                // is now mapped to its declared status by GlobalExceptionHandler).
                .andExpect(status().isBadRequest());
    }
}
