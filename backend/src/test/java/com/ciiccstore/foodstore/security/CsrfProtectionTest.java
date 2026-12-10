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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * CSRF protection tests: state-changing endpoints reject requests that lack a
 * valid CSRF token (403) and accept requests that carry one.
 * <p>
 * CSRF tokens are obtained from a preceding GET response's {@code XSRF-TOKEN}
 * cookie (set by {@code CookieCsrfTokenRepository}) and sent back as both the
 * {@code Cookie} header and the {@code X-XSRF-TOKEN} header, just as a browser
 * would.
 * <p>
 * {@link EmailVerificationService} is replaced with a mock by
 * {@link SecurityTestConfig}, so verification code {@code 123456} is accepted
 * for every purpose and no real emails are sent.
 */
@SpringBootTest
@ActiveProfiles("test")
class CsrfProtectionTest {

    private static final String PASSWORD = "Password123";
    private static final String NEW_PASSWORD = "NewPassword123";
    private static final String VERIFICATION_CODE = "123456";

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

    @BeforeEach
    void setUp() {
        // Orders may reference accounts (left over from other test classes),
        // so delete orders before accounts.
        orderRepository.deleteAll();
        userAccountRepository.deleteAll();
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilter(springSecurityFilterChain)
                .build();
    }

    // ------------------------------------------------------------ missing token -> 403

    @Test
    void registerRejectsMissingCsrfToken() throws Exception {
        postWithoutCsrf("/api/auth/register",
                "{\"fullName\":\"Alice\",\"email\":\"alice@example.com\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isForbidden());
    }

    @Test
    void loginRejectsMissingCsrfToken() throws Exception {
        postWithoutCsrf("/api/auth/login",
                "{\"email\":\"alice@example.com\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isForbidden());
    }

    @Test
    void verifyCodeRejectsMissingCsrfToken() throws Exception {
        postWithoutCsrf("/api/auth/verify-code",
                "{\"email\":\"alice@example.com\",\"code\":\"" + VERIFICATION_CODE + "\",\"purpose\":\"REGISTRATION\"}")
                .andExpect(status().isForbidden());
    }

    @Test
    void resendCodeRejectsMissingCsrfToken() throws Exception {
        postWithoutCsrf("/api/auth/resend-code",
                "{\"email\":\"alice@example.com\",\"purpose\":\"REGISTRATION\"}")
                .andExpect(status().isForbidden());
    }

    @Test
    void placeOrderRejectsMissingCsrfToken() throws Exception {
        postWithoutCsrf("/api/orders", "{\"guestId\":\"guest-session-1\"}")
                .andExpect(status().isForbidden());
    }

    @Test
    void changePasswordRejectsMissingCsrfToken() throws Exception {
        putWithoutCsrf("/api/customer/security/password",
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"" + NEW_PASSWORD + "\"}")
                .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------ valid token -> success

    @Test
    void registerAcceptsValidCsrfToken() throws Exception {
        csrfPost("/api/auth/register",
                "{\"fullName\":\"Alice\",\"email\":\"alice@example.com\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isCreated());
    }

    @Test
    void verifyCodeAcceptsValidCsrfToken() throws Exception {
        String email = "verify-ok@example.com";
        registerAccount(email);

        csrfPost("/api/auth/verify-code",
                "{\"email\":\"" + email + "\",\"code\":\"" + VERIFICATION_CODE + "\",\"purpose\":\"REGISTRATION\"}")
                .andExpect(status().isOk());
    }

    @Test
    void loginAcceptsValidCsrfToken() throws Exception {
        String email = "login-ok@example.com";
        registerAndVerifyAccount(email);

        csrfPost("/api/auth/login",
                "{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isAccepted());
    }

    @Test
    void changePasswordAcceptsValidCsrfToken() throws Exception {
        String email = "pw-ok@example.com";
        // The account must exist and be email-verified before OTC login can succeed.
        registerAndVerifyAccount(email);
        MockHttpSession session = loginAndEstablishSession(email);

        csrfPut("/api/customer/security/password",
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"" + NEW_PASSWORD + "\"}", session)
                .andExpect(status().isOk());
    }

    // ------------------------------------------------------------ helpers

    /**
     * Performs a JSON POST with no CSRF token (no {@code XSRF-TOKEN} cookie and
     * no {@code X-XSRF-TOKEN} header).
     */
    private ResultActions postWithoutCsrf(String uri, String body) throws Exception {
        return mockMvc.perform(post(uri)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    /**
     * Performs a JSON PUT with no CSRF token.
     */
    private ResultActions putWithoutCsrf(String uri, String body) throws Exception {
        return mockMvc.perform(put(uri)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    /**
     * Performs a JSON POST with a fresh CSRF token from the {@code XSRF-TOKEN}
     * cookie. The token is sent back both as a cookie (so the server can load it
     * via {@code CookieCsrfTokenRepository#loadToken}) and as the
     * {@code X-XSRF-TOKEN} header (so the server can validate it).
     */
    private ResultActions csrfPost(String uri, String body) throws Exception {
        String token = csrfToken();
        return mockMvc.perform(post(uri)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .cookie(new Cookie("XSRF-TOKEN", token))
                .header("X-XSRF-TOKEN", token));
    }

    /**
     * Performs a JSON PUT with a fresh CSRF token, replaying the given session
     * (if any) so authenticated endpoints can be reached.
     */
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
     * Registers an account with a fresh email.
     */
    private void registerAccount(String email) throws Exception {
        csrfPost("/api/auth/register",
                "{\"fullName\":\"User\",\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isCreated());
    }

    /**
     * Registers an account and completes the REGISTRATION verification so it is
     * enabled and email-verified.
     */
    private void registerAndVerifyAccount(String email) throws Exception {
        registerAccount(email);

        csrfPost("/api/auth/verify-code",
                "{\"email\":\"" + email + "\",\"code\":\"" + VERIFICATION_CODE + "\",\"purpose\":\"REGISTRATION\"}")
                .andExpect(status().isOk());
    }

    /**
     * Logs in with OTC (202 requiresCode) and verifies the LOGIN code,
     * returning the session established by the controller. The account must
     * already be registered and email-verified (see {@link #registerAndVerifyAccount}).
     */
    private MockHttpSession loginAndEstablishSession(String email) throws Exception {
        csrfPost("/api/auth/login",
                "{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isAccepted());

        MvcResult result = csrfPost("/api/auth/verify-code",
                "{\"email\":\"" + email + "\",\"code\":\"" + VERIFICATION_CODE + "\",\"purpose\":\"LOGIN\"}")
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession();
    }
}
