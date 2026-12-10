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
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;

import jakarta.servlet.Filter;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Authorization tests: protected endpoints reject unauthenticated requests, and
 * a {@code CUSTOMER} cannot access staff, chef or admin endpoints while customer
 * endpoints are accessible to them.
 * <p>
 * {@link EmailVerificationService} is replaced with a mock by
 * {@link SecurityTestConfig}, so no real emails are sent.
 */
@SpringBootTest
@ActiveProfiles("test")
class AuthorizationTest {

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
    void setUp() throws Exception {
        // Orders may reference accounts (left over from other test classes),
        // so delete orders before accounts.
        orderRepository.deleteAll();
        userAccountRepository.deleteAll();
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilter(springSecurityFilterChain)
                .build();
    }

    /**
     * Returns a fresh CSRF token from the {@code XSRF-TOKEN} cookie.
     */
    private String csrfToken() throws Exception {
        return java.util.Arrays.stream(mockMvc.perform(get("/api/products"))
                .andReturn()
                .getResponse()
                .getCookies())
                .filter(cookie -> "XSRF-TOKEN".equals(cookie.getName()))
                .findFirst()
                .map(jakarta.servlet.http.Cookie::getValue)
                .orElseThrow(() -> new IllegalStateException("No XSRF-TOKEN cookie"));
    }

    @Test
    void customerProfileRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customerProfileAccessibleWhenAuthenticated() throws Exception {
        // Register an account so it exists in the store.
        String token = csrfToken();
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Carol\",\"email\":\"carol@example.com\",\"password\":\"Password123\"}")
                        .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token))
                .andExpect(status().isCreated());

        // Establish a security context for the account, as the OTC login flow
        // would, and place it in a session.
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "carol@example.com",
                        "password",
                        List.of(() -> "ROLE_CUSTOMER")
                )
        );
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk());
    }

    @Test
    void staffEndpointRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/staff/anything"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminEndpointRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/admin/anything"))
                .andExpect(status().isUnauthorized());
    }

    /**
     * Registers a CUSTOMER account and returns a session whose security context
     * carries {@code ROLE_CUSTOMER}, as the OTC login flow would establish after
     * successful verification.
     */
    private MockHttpSession customerSession(String email) throws Exception {
        // Register an account so it exists in the store.
        String token = csrfToken();
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Carol\",\"email\":\"" + email + "\",\"password\":\"Password123\"}")
                        .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token))
                .andExpect(status().isCreated());

        // Establish a security context for the account, as the OTC login flow
        // would, and place it in a session.
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        email,
                        "password",
                        List.of(() -> "ROLE_CUSTOMER")
                )
        );
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        return session;
    }

    @Test
    void customerCannotAccessStaffEndpoints() throws Exception {
        MockHttpSession session = customerSession("staff-customer@example.com");

        mockMvc.perform(get("/api/staff/orders").session(session))
                .andExpect(status().isForbidden());
    }

    @Test
    void customerCannotAccessChefEndpoints() throws Exception {
        MockHttpSession session = customerSession("chef-customer@example.com");

        mockMvc.perform(get("/api/chef/queue").session(session))
                .andExpect(status().isForbidden());
    }

    @Test
    void customerCannotAccessAdminEndpoints() throws Exception {
        MockHttpSession session = customerSession("admin-customer@example.com");

        mockMvc.perform(get("/api/admin/accounts").session(session))
                .andExpect(status().isForbidden());
    }

    @Test
    void customerCanAccessCustomerEndpoints() throws Exception {
        MockHttpSession session = customerSession("customer-profile@example.com");

        mockMvc.perform(get("/api/customer/profile").session(session))
                .andExpect(status().isOk());
    }
}
