package com.ciiccstore.foodstore.chef;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.order.Order;
import com.ciiccstore.foodstore.order.OrderRepository;
import com.ciiccstore.foodstore.order.OrderStatus;
import com.ciiccstore.foodstore.order.OrderType;
import com.ciiccstore.foodstore.order.PaymentMethod;

import jakarta.servlet.Filter;
import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Tests the chef kitchen endpoints end to end through the real filter chain:
 * authorization (CHEF/ADMIN only), the kitchen queue (CONFIRMED + PREPARING),
 * and the start-preparation / mark-ready status transitions.
 */
@SpringBootTest
@ActiveProfiles("test")
class ChefControllerTest {

    private static final String CHEF_EMAIL = "chef@example.com";
    private static final String CUSTOMER_EMAIL = "customer@example.com";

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

    @Test
    void unauthenticatedRequestsAreRejected() throws Exception {
        mockMvc.perform(get("/api/chef/queue"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customerCannotAccessChefEndpoints() throws Exception {
        mockMvc.perform(get("/api/chef/queue").session(customerSession(CUSTOMER_EMAIL)))
                .andExpect(status().isForbidden());
    }

    @Test
    void chefListsKitchenQueueConfirmedAndPreparingOnly() throws Exception {
        orderRepository.saveAndFlush(saveOrder(OrderStatus.CONFIRMED));
        orderRepository.saveAndFlush(saveOrder(OrderStatus.PREPARING));
        orderRepository.saveAndFlush(saveOrder(OrderStatus.PENDING));   // not in queue
        orderRepository.saveAndFlush(saveOrder(OrderStatus.READY));     // not in queue

        mockMvc.perform(get("/api/chef/queue").session(chefSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2));
    }

    @Test
    void chefGetsOrderDetails() throws Exception {
        Order order = saveOrder(OrderStatus.PREPARING);

        mockMvc.perform(get("/api/chef/orders/" + order.getId()).session(chefSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(order.getId().intValue()))
                .andExpect(jsonPath("$.orderCode").value(order.getOrderCode()))
                .andExpect(jsonPath("$.status").value("PREPARING"));
    }

    @Test
    void startPreparationMovesConfirmedToPreparing() throws Exception {
        Order order = saveOrder(OrderStatus.CONFIRMED);

        mockMvc.perform(withCsrf(
                post("/api/chef/orders/" + order.getId() + "/start-preparation")
                        .param("chefEmail", CHEF_EMAIL),
                chefSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PREPARING"));

        assertThatOrderIs(order.getId(), OrderStatus.PREPARING);
    }

    @Test
    void startPreparationRejectsNonConfirmedOrder() throws Exception {
        Order order = saveOrder(OrderStatus.PENDING);

        mockMvc.perform(withCsrf(
                post("/api/chef/orders/" + order.getId() + "/start-preparation")
                        .param("chefEmail", CHEF_EMAIL),
                chefSession()))
                .andExpect(status().isConflict());
    }

    @Test
    void startPreparationRequiresChefEmail() throws Exception {
        Order order = saveOrder(OrderStatus.CONFIRMED);

        mockMvc.perform(withCsrf(
                post("/api/chef/orders/" + order.getId() + "/start-preparation"),
                chefSession()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void markReadyMovesPreparingToReady() throws Exception {
        Order order = saveOrder(OrderStatus.PREPARING);
        order.setPreparedByChef(CHEF_EMAIL);
        orderRepository.saveAndFlush(order);

        mockMvc.perform(withCsrf(
                post("/api/chef/orders/" + order.getId() + "/mark-ready")
                        .param("chefEmail", CHEF_EMAIL),
                chefSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"));

        Order refreshed = orderRepository.findById(order.getId()).orElseThrow();
        assertThat(refreshed.getStatus()).isEqualTo(OrderStatus.READY);
    }

    @Test
    void markReadyRejectsNonPreparingOrder() throws Exception {
        Order order = saveOrder(OrderStatus.CONFIRMED);

        mockMvc.perform(withCsrf(
                post("/api/chef/orders/" + order.getId() + "/mark-ready")
                        .param("chefEmail", CHEF_EMAIL),
                chefSession()))
                .andExpect(status().isConflict());
    }

    @Test
    void markReadyRequiresChefEmail() throws Exception {
        Order order = saveOrder(OrderStatus.PREPARING);

        mockMvc.perform(withCsrf(
                post("/api/chef/orders/" + order.getId() + "/mark-ready"),
                chefSession()))
                .andExpect(status().isBadRequest());
    }

    // ========================================================================
    // HELPERS
    // ========================================================================

    private MockHttpSession chefSession() {
        if (userAccountRepository.findByEmailIgnoreCase(CHEF_EMAIL).isEmpty()) {
            UserAccount account = new UserAccount();
            account.setFullName("Test Chef");
            account.setEmail(CHEF_EMAIL);
            account.setPassword("password");
            account.setRole(AccountRole.CHEF);
            account.setEnabled(true);
            account.setEmailVerified(true);
            userAccountRepository.saveAndFlush(account);
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        CHEF_EMAIL,
                        "password",
                        List.of(() -> "ROLE_CHEF")
                )
        );
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        return session;
    }

    private MockHttpSession customerSession(String email) {
        UserAccount account = new UserAccount();
        account.setFullName("Test Customer");
        account.setEmail(email);
        account.setPassword("password");
        account.setRole(AccountRole.CUSTOMER);
        account.setEnabled(true);
        account.setEmailVerified(true);
        userAccountRepository.saveAndFlush(account);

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

    private Order saveOrder(OrderStatus status) {
        Order order = new Order();
        order.setOrderCode("FS-TEST-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        order.setCustomerName("Test Customer");
        order.setContactNumber("09123456789");
        order.setOrderType(OrderType.TAKEOUT);
        order.setPaymentMethod(PaymentMethod.CASH);
        order.setSubtotal(BigDecimal.TEN);
        order.setTotal(BigDecimal.TEN);
        order.setStatus(status);
        return orderRepository.saveAndFlush(order);
    }

    private void assertThatOrderIs(Long orderId, OrderStatus expected) {
        Order refreshed = orderRepository.findById(orderId).orElseThrow();
        assertThat(refreshed.getStatus()).isEqualTo(expected);
    }
}
