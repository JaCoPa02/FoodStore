package com.ciiccstore.foodstore.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;

import jakarta.servlet.Filter;
import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.UUID;

/**
 * Tests the admin account-management endpoints end to end through the real
 * filter chain: authorization (ADMIN only), account creation (STAFF/CHEF only,
 * never ADMIN/CUSTOMER), update, deactivation (last-ADMIN protection), and
 * CSRF protection on state-changing requests.
 */
@SpringBootTest
@ActiveProfiles("test")
class AdminControllerTest {

    private static final String ADMIN_EMAIL = "admin@example.com";
    private static final String STAFF_EMAIL = "staff@example.com";
    private static final String CUSTOMER_EMAIL = "customer@example.com";

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        userAccountRepository.deleteAll();
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilter(springSecurityFilterChain)
                .build();
    }

    @Test
    void unauthenticatedRequestsAreRejected() throws Exception {
        mockMvc.perform(get("/api/admin/accounts"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void nonAdminCannotAccessAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/accounts").session(customerSession(CUSTOMER_EMAIL)))
                .andExpect(status().isForbidden());
    }

    @Test
    void staffCannotAccessAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/accounts").session(staffSession(STAFF_EMAIL)))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminListsAccounts() throws Exception {
        // Seed accounts directly so an admin exists to authenticate as.
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);
        seedAccount("sally@example.com", AccountRole.STAFF);
        seedAccount("carl@example.com", AccountRole.CHEF);

        mockMvc.perform(get("/api/admin/accounts").session(adminSession(ADMIN_EMAIL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    void adminGetsAccountById() throws Exception {
        UserAccount saved = seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);

        mockMvc.perform(get("/api/admin/accounts/" + saved.getId()).session(adminSession(ADMIN_EMAIL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(saved.getId().intValue()))
                .andExpect(jsonPath("$.email").value(ADMIN_EMAIL))
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    void adminCreatesStaffAccount() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);

        String json = """
            {"fullName":"Sally Staff","email":"sally@example.com","password":"StaffPass123!","role":"STAFF"}
            """;

        mockMvc.perform(withCsrf(post("/api/admin/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("sally@example.com"))
                .andExpect(jsonPath("$.role").value("STAFF"))
                .andExpect(jsonPath("$.enabled").value(true));
    }

    @Test
    void adminCreatesChefAccount() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);

        String json = """
            {"fullName":"Carl Chef","email":"carl@example.com","password":"ChefPass123!","role":"CHEF"}
            """;

        mockMvc.perform(withCsrf(post("/api/admin/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("carl@example.com"))
                .andExpect(jsonPath("$.role").value("CHEF"));
    }

    @Test
    void adminCannotCreateAdminAccount() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);

        String json = """
            {"fullName":"Evil Admin","email":"evil@example.com","password":"Pass123!","role":"ADMIN"}
            """;

        mockMvc.perform(withCsrf(post("/api/admin/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminCannotCreateCustomerAccount() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);

        String json = """
            {"fullName":"Buyer","email":"buyer@example.com","password":"Pass123!","role":"CUSTOMER"}
            """;

        mockMvc.perform(withCsrf(post("/api/admin/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminCannotCreateDuplicateEmail() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);
        seedAccount("sally@example.com", AccountRole.STAFF);

        String json = """
            {"fullName":"Sally Dup","email":"sally@example.com","password":"StaffPass123!","role":"STAFF"}
            """;

        mockMvc.perform(withCsrf(post("/api/admin/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isConflict());
    }

    @Test
    void adminCreateRejectsMissingRole() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);

        String json = """
            {"fullName":"No Role","email":"noreply@example.com","password":"Pass123!"}
            """;

        mockMvc.perform(withCsrf(post("/api/admin/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminUpdatesAccount() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);
        UserAccount staff = seedAccount("sally@example.com", AccountRole.STAFF);

        String json = """
            {"fullName":"Sally Updated","email":"sally@example.com","password":"NewPass123!","role":"STAFF","enabled":true}
            """;

        mockMvc.perform(withCsrf(put("/api/admin/accounts/" + staff.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Sally Updated"))
                .andExpect(jsonPath("$.role").value("STAFF"));
    }

    @Test
    void adminCannotEscalateToAdminRole() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);
        UserAccount staff = seedAccount("sally@example.com", AccountRole.STAFF);

        String json = """
            {"fullName":"Sally","email":"sally@example.com","password":"Pass123!","role":"ADMIN"}
            """;

        mockMvc.perform(withCsrf(put("/api/admin/accounts/" + staff.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminDeactivatesAccount() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);
        UserAccount staff = seedAccount("sally@example.com", AccountRole.STAFF);

        mockMvc.perform(withCsrf(delete("/api/admin/accounts/" + staff.getId()),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isOk());

        UserAccount refreshed = userAccountRepository.findById(staff.getId()).orElseThrow();
        assertThat(refreshed.isEnabled()).isFalse();
    }

    @Test
    void adminCannotDeactivateLastAdmin() throws Exception {
        seedAccount(ADMIN_EMAIL, AccountRole.ADMIN);
        UserAccount admin = userAccountRepository.findByEmailIgnoreCase(ADMIN_EMAIL).orElseThrow();

        mockMvc.perform(withCsrf(delete("/api/admin/accounts/" + admin.getId()),
                adminSession(ADMIN_EMAIL)))
                .andExpect(status().isBadRequest());
    }

    // ========================================================================
    // HELPERS
    // ========================================================================

    private UserAccount seedAccount(String email, AccountRole role) {
        UserAccount account = new UserAccount();
        account.setFullName("Test " + role);
        account.setEmail(email);
        account.setPassword("password");
        account.setRole(role);
        account.setEnabled(true);
        account.setEmailVerified(true);
        return userAccountRepository.saveAndFlush(account);
    }

    private MockHttpSession adminSession(String email) {
        return sessionFor(email, AccountRole.ADMIN);
    }

    private MockHttpSession staffSession(String email) {
        return sessionFor(email, AccountRole.STAFF);
    }

    private MockHttpSession customerSession(String email) {
        return sessionFor(email, AccountRole.CUSTOMER);
    }

    private MockHttpSession sessionFor(String email, AccountRole role) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        email,
                        "password",
                        List.of(() -> "ROLE_" + role.name())
                )
        );
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        return session;
    }

    /**
     * Adds the XSRF-TOKEN cookie and header that the CsrfTokenRepository
     * expects, as a browser would send after fetching the CSRF token.
     */
    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder withCsrf(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
            MockHttpSession session
    ) throws Exception {

        String token = java.util.Arrays.stream(mockMvc.perform(get("/api/products"))
                        .andReturn()
                        .getResponse()
                        .getCookies())
                .filter(cookie -> "XSRF-TOKEN".equals(cookie.getName()))
                .findFirst()
                .map(Cookie::getValue)
                .orElseThrow(() -> new IllegalStateException("No XSRF-TOKEN cookie"));

        return request
                .cookie(new Cookie("XSRF-TOKEN", token))
                .header("X-XSRF-TOKEN", token)
                .session(session);
    }
}
