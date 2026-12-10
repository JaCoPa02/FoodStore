package com.ciiccstore.foodstore.staff;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.category.Category;
import com.ciiccstore.foodstore.category.CategoryRepository;
import com.ciiccstore.foodstore.order.Order;
import com.ciiccstore.foodstore.order.OrderRepository;
import com.ciiccstore.foodstore.order.OrderStatus;
import com.ciiccstore.foodstore.order.OrderType;
import com.ciiccstore.foodstore.order.PaymentMethod;
import com.ciiccstore.foodstore.product.Product;
import com.ciiccstore.foodstore.product.ProductRepository;
import com.ciiccstore.foodstore.product.ProductType;

import jakarta.servlet.Filter;
import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

/**
 * Tests the staff order endpoints end to end through the real filter chain:
 * authorization (STAFF/ADMIN only), status transitions and the pickup-code
 * verification that completes a pickup.
 */
@SpringBootTest
@ActiveProfiles("test")
class StaffControllerTest {

    private static final String STAFF_EMAIL = "staff@example.com";
    private static final String CUSTOMER_EMAIL = "customer@example.com";
    private static final String PICKUP_CODE = "123456";

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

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
        mockMvc.perform(get("/api/staff/orders"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customerCannotAccessStaffEndpoints() throws Exception {
        mockMvc.perform(get("/api/staff/orders").session(customerSession(CUSTOMER_EMAIL)))
                .andExpect(status().isForbidden());
    }

    @Test
    void staffListsAllOrdersWithoutTrackingTokens() throws Exception {
        orderRepository.saveAndFlush(saveOrder(OrderStatus.PENDING));
        orderRepository.saveAndFlush(saveOrder(OrderStatus.CANCELLED));

        mockMvc.perform(get("/api/staff/orders").session(staffSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].trackingToken").doesNotExist())
                .andExpect(jsonPath("$.content[1].trackingToken").doesNotExist());
    }

    @Test
    void staffGetsOrderDetails() throws Exception {
        Order order = saveOrder(OrderStatus.CONFIRMED);

        mockMvc.perform(get("/api/staff/orders/" + order.getId()).session(staffSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(order.getId().intValue()))
                .andExpect(jsonPath("$.orderCode").value(order.getOrderCode()))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.trackingToken").doesNotExist());
    }

    @Test
    void confirmOrderMovesPendingToConfirmed() throws Exception {
        Order order = saveOrder(OrderStatus.PENDING);

        mockMvc.perform(withCsrf(post("/api/staff/orders/" + order.getId() + "/confirm"), staffSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.trackingToken").doesNotExist());

        assertThatOrderIs(order.getId(), OrderStatus.CONFIRMED);
    }

    @Test
    void confirmOrderRejectsNonPendingOrder() throws Exception {
        Order order = saveOrder(OrderStatus.CONFIRMED);

        mockMvc.perform(withCsrf(post("/api/staff/orders/" + order.getId() + "/confirm"), staffSession()))
                .andExpect(status().isConflict());
    }

    @Test
    void createOrderGeneratesPickupCodeForCounterOrder() throws Exception {
        Category category = new Category();
        category.setName("Test Category");
        categoryRepository.saveAndFlush(category);

        Product product = new Product();
        product.setName("Test Product");
        product.setPrice(BigDecimal.TEN);
        product.setAvailable(true);
        product.setType(ProductType.SINGLE);
        product.setCategory(category);
        productRepository.saveAndFlush(product);

        String content = "{\"customerName\":\"Walk-in Customer\",\"contactNumber\":\"09123456789\",\"orderType\":\"TAKEOUT\",\"paymentMethod\":\"CASH\",\"items\":[{\"productId\":" + product.getId() + ",\"quantity\":1}]}";

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/create")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(content),
                staffSession()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderCode").exists())
                .andExpect(jsonPath("$.pickupCode").exists())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.trackingToken").doesNotExist());
    }

    @Test
    void cancelOrderRequiresReason() throws Exception {
        Order order = saveOrder(OrderStatus.PENDING);

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + order.getId() + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"),
                staffSession()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cancelOrderMovesPendingOrConfirmedToCancelled() throws Exception {
        Order pending = saveOrder(OrderStatus.PENDING);
        Order confirmed = saveOrder(OrderStatus.CONFIRMED);

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + pending.getId() + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Out of stock.\"}"),
                staffSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + confirmed.getId() + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Customer request.\"}"),
                staffSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertThatOrderIs(pending.getId(), OrderStatus.CANCELLED);
        assertThatOrderIs(confirmed.getId(), OrderStatus.CANCELLED);
    }

    @Test
    void cancelOrderRejectsNonCancellableStatus() throws Exception {
        Order ready = saveOrder(OrderStatus.READY);

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + ready.getId() + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Any reason.\"}"),
                staffSession()))
                .andExpect(status().isConflict());
    }

    @Test
    void completePickupVerifiesPresentedCodeAndCompletes() throws Exception {
        Order order = saveReadyOrder(PICKUP_CODE);

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + order.getId() + "/pickup-complete")
                        .param("pickupCode", PICKUP_CODE),
                staffSession()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        Order refreshed = orderRepository.findById(order.getId()).orElseThrow();
        assertThat(refreshed.getStatus()).isEqualTo(OrderStatus.COMPLETED);
        assertThat(refreshed.isPickupCodeVerified()).isTrue();
    }

    @Test
    void completePickupRejectsNonReadyOrder() throws Exception {
        Order order = saveOrder(OrderStatus.PENDING);

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + order.getId() + "/pickup-complete")
                        .param("pickupCode", PICKUP_CODE),
                staffSession()))
                .andExpect(status().isConflict());
    }

    @Test
    void completePickupRejectsWrongAndExpiredCodes() throws Exception {
        Order order = saveReadyOrder(PICKUP_CODE);

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + order.getId() + "/pickup-complete")
                        .param("pickupCode", "000000"),
                staffSession()))
                .andExpect(status().isForbidden());

        order.setPickupCodeExpiresAt(LocalDateTime.now().minusMinutes(1));
        orderRepository.saveAndFlush(order);

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + order.getId() + "/pickup-complete")
                        .param("pickupCode", PICKUP_CODE),
                staffSession()))
                .andExpect(status().isConflict());
    }

    @Test
    void completePickupRequiresCodeParameter() throws Exception {
        Order order = saveReadyOrder(PICKUP_CODE);

        mockMvc.perform(withCsrf(
                post("/api/staff/orders/" + order.getId() + "/pickup-complete"),
                staffSession()))
                .andExpect(status().isBadRequest());
    }

    // ========================================================================
    // HELPERS
    // ========================================================================

    private MockHttpSession staffSession() {
        if (userAccountRepository.findByEmailIgnoreCase(STAFF_EMAIL).isEmpty()) {
            UserAccount account = new UserAccount();
            account.setFullName("Test Staff");
            account.setEmail(STAFF_EMAIL);
            account.setPassword("password");
            account.setRole(AccountRole.STAFF);
            account.setEnabled(true);
            account.setEmailVerified(true);
            userAccountRepository.saveAndFlush(account);
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        STAFF_EMAIL,
                        "password",
                        List.of(() -> "ROLE_STAFF")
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
    private MockHttpServletRequestBuilder withCsrf(
            MockHttpServletRequestBuilder request,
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

    private Order saveReadyOrder(String pickupCode) {
        Order order = saveOrder(OrderStatus.READY);
        order.setPickupCodeHash(hash(pickupCode));
        order.setPickupCodeExpiresAt(LocalDateTime.now().plusMinutes(15));
        order.setPickupCodeVerified(false);
        order.setPickupCodeAttempts(0);
        return orderRepository.saveAndFlush(order);
    }

    private void assertThatOrderIs(Long orderId, OrderStatus expected) {
        Order refreshed = orderRepository.findById(orderId).orElseThrow();
        assertThat(refreshed.getStatus()).isEqualTo(expected);
    }

    private String hash(String code) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return Base64.getEncoder().encodeToString(
                    digest.digest(code.getBytes(StandardCharsets.UTF_8))
            );
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to hash test code.", exception);
        }
    }
}
