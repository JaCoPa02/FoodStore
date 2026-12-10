package com.ciiccstore.foodstore.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ciiccstore.foodstore.category.Category;
import com.ciiccstore.foodstore.category.CategoryRepository;
import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.order.OrderRepository;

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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.util.List;

/**
 * Tests the product management endpoints end to end through the real filter
 * chain: authorization (STAFF / CHEF / ADMIN only), input validation, create,
 * update and soft deactivate (available = false).
 */
@SpringBootTest
@ActiveProfiles("test")
class ProductControllerTest {

    private static final String STAFF_EMAIL = "staff-product@example.com";
    private static final String CHEF_EMAIL = "chef-product@example.com";
    private static final String ADMIN_EMAIL = "admin-product@example.com";
    private static final String CUSTOMER_EMAIL = "customer-product@example.com";

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        // Orders may reference accounts (left over from other test classes),
        // so delete orders before accounts. Products reference categories, so
        // delete products before categories.
        orderRepository.deleteAll();
        productRepository.deleteAll();
        categoryRepository.deleteAll();
        userAccountRepository.deleteAll();
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilter(springSecurityFilterChain)
                .build();
    }

    @Test
    void unauthenticatedRequestsAreRejected() throws Exception {
        // A valid CSRF token is attached so that the request fails on
        // authentication (401), not on CSRF (403).
        String token = csrfToken();

        mockMvc.perform(post("/api/products")
                        .cookie(new Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createProductBody(1L)))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/products/1")
                        .cookie(new Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Whatever\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/products/1")
                        .cookie(new Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customerCannotManageProducts() throws Exception {
        String body = createProductBody(999L);

        mockMvc.perform(withCsrf(post("/api/products"), customerSession(CUSTOMER_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        mockMvc.perform(withCsrf(put("/api/products/1"), customerSession(CUSTOMER_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        mockMvc.perform(withCsrf(delete("/api/products/1"), customerSession(CUSTOMER_EMAIL)))
                .andExpect(status().isForbidden());
    }

    @Test
    void staffCanCreateProduct() throws Exception {
        Category category = saveCategory("Bakery");

        mockMvc.perform(withCsrf(post("/api/products"), staffSession(STAFF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createProductBody(category.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.name").value("Sourdough Loaf"))
                .andExpect(jsonPath("$.description").value("Freshly baked sourdough."))
                .andExpect(jsonPath("$.type").value("SINGLE"))
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.category.id").value(category.getId().intValue()));

        productRepository.findAll().stream()
                .findFirst()
                .ifPresentOrElse(
                        product -> {
                            assertThat(product.getName()).isEqualTo("Sourdough Loaf");
                            assertThat(product.getPrice())
                                    .isEqualByComparingTo(BigDecimal.valueOf(4.50));
                            assertThat(product.getAvailable()).isTrue();
                            assertThat(product.getCategory().getId())
                                    .isEqualTo(category.getId());
                        },
                        () -> {
                            throw new AssertionError("Product was not persisted.");
                        }
                );
    }

    @Test
    void createProductRejectsInvalidInput() throws Exception {
        Category category = saveCategory("Bakery");

        // Blank name.
        mockMvc.perform(withCsrf(post("/api/products"), staffSession(STAFF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"description\":\"x\",\"price\":\"4.50\",\"type\":\"SINGLE\",\"categoryId\":"
                                + category.getId() + "}"))
                .andExpect(status().isBadRequest());

        // Null price.
        mockMvc.perform(withCsrf(post("/api/products"), staffSession(STAFF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bread\",\"description\":\"x\",\"type\":\"SINGLE\",\"categoryId\":"
                                + category.getId() + "}"))
                .andExpect(status().isBadRequest());

        // Negative price.
        mockMvc.perform(withCsrf(post("/api/products"), staffSession(STAFF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bread\",\"description\":\"x\",\"price\":\"-1.00\",\"type\":\"SINGLE\",\"categoryId\":"
                                + category.getId() + "}"))
                .andExpect(status().isBadRequest());

        // Missing category.
        mockMvc.perform(withCsrf(post("/api/products"), staffSession(STAFF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bread\",\"description\":\"x\",\"price\":\"4.50\",\"type\":\"SINGLE\"}"))
                .andExpect(status().isBadRequest());

        // Unknown category.
        mockMvc.perform(withCsrf(post("/api/products"), staffSession(STAFF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bread\",\"description\":\"x\",\"price\":\"4.50\",\"type\":\"SINGLE\",\"categoryId\":999}"))
                .andExpect(status().isNotFound());

        assertThat(productRepository.findAll()).isEmpty();
    }

    @Test
    void staffCanUpdateProduct() throws Exception {
        Category category = saveCategory("Bakery");
        Product product = saveProduct("Sourdough Loaf", BigDecimal.valueOf(4.50), category);

        mockMvc.perform(withCsrf(put("/api/products/" + product.getId()), staffSession(STAFF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sourdough Loaf (Large)\",\"price\":\"5.00\",\"available\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(product.getId().intValue()))
                .andExpect(jsonPath("$.name").value("Sourdough Loaf (Large)"))
                .andExpect(jsonPath("$.price").value(5.00))
                .andExpect(jsonPath("$.available").value(false));

        Product refreshed = productRepository.findById(product.getId()).orElseThrow();
        assertThat(refreshed.getName()).isEqualTo("Sourdough Loaf (Large)");
        assertThat(refreshed.getPrice()).isEqualByComparingTo(BigDecimal.valueOf(5.00));
        assertThat(refreshed.getAvailable()).isFalse();
        // Unchanged fields stay as they were.
        assertThat(refreshed.getDescription()).isEqualTo("Test description");
        assertThat(refreshed.getCategory().getId()).isEqualTo(category.getId());
    }

    @Test
    void updateProductRejectsUnknownProduct() throws Exception {
        mockMvc.perform(withCsrf(put("/api/products/999"), staffSession(STAFF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Whatever\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void staffCanDeactivateProduct() throws Exception {
        Category category = saveCategory("Bakery");
        Product product = saveProduct("Sourdough Loaf", BigDecimal.valueOf(4.50), category);

        mockMvc.perform(withCsrf(delete("/api/products/" + product.getId()), staffSession(STAFF_EMAIL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Product deactivated."));

        Product refreshed = productRepository.findById(product.getId()).orElseThrow();
        assertThat(refreshed.getAvailable()).isFalse();

        // Deactivated products are excluded from the public product list.
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(0));
    }

    @Test
    void deactivateProductRejectsUnknownProduct() throws Exception {
        mockMvc.perform(withCsrf(delete("/api/products/999"), staffSession(STAFF_EMAIL)))
                .andExpect(status().isNotFound());
    }

    @Test
    void chefAndAdminCanCreateProducts() throws Exception {
        Category category = saveCategory("Bakery");

        mockMvc.perform(withCsrf(post("/api/products"), chefSession(CHEF_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createProductBody(category.getId())))
                .andExpect(status().isCreated());

        mockMvc.perform(withCsrf(post("/api/products"), adminSession(ADMIN_EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createProductBody(category.getId())))
                .andExpect(status().isCreated());

        assertThat(productRepository.findAll()).hasSize(2);
    }

    // ========================================================================
    // HELPERS
    // ========================================================================

    private MockHttpSession staffSession(String email) {
        return session(email, AccountRole.STAFF, "ROLE_STAFF");
    }

    private MockHttpSession chefSession(String email) {
        return session(email, AccountRole.CHEF, "ROLE_CHEF");
    }

    private MockHttpSession adminSession(String email) {
        return session(email, AccountRole.ADMIN, "ROLE_ADMIN");
    }

    private MockHttpSession customerSession(String email) {
        return session(email, AccountRole.CUSTOMER, "ROLE_CUSTOMER");
    }

    private MockHttpSession session(
            String email,
            AccountRole role,
            String authority
    ) {
        if (userAccountRepository.findByEmailIgnoreCase(email).isEmpty()) {
            UserAccount account = new UserAccount();
            account.setFullName("Test " + role);
            account.setEmail(email);
            account.setPassword("password");
            account.setRole(role);
            account.setEnabled(true);
            account.setEmailVerified(true);
            userAccountRepository.saveAndFlush(account);
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        email,
                        "password",
                        List.of(() -> authority)
                )
        );
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        return session;
    }

    private Category saveCategory(String name) {
        Category category = new Category();
        category.setName(name);
        category.setDescription("Test category: " + name);
        category.setActive(true);
        return categoryRepository.saveAndFlush(category);
    }

    private Product saveProduct(String name, BigDecimal price, Category category) {
        Product product = new Product();
        product.setName(name);
        product.setDescription("Test description");
        product.setPrice(price);
        product.setImageUrl("/images/test.png");
        product.setType(ProductType.SINGLE);
        product.setAvailable(true);
        product.setCategory(category);
        return productRepository.saveAndFlush(product);
    }

    private String createProductBody(Long categoryId) {
        return "{\"name\":\"Sourdough Loaf\",\"description\":\"Freshly baked sourdough.\","
                + "\"price\":\"4.50\",\"imageUrl\":\"/images/sourdough.png\",\"type\":\"SINGLE\","
                + "\"categoryId\":" + categoryId + ",\"available\":true}";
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
                .map(Cookie::getValue)
                .orElseThrow(() -> new IllegalStateException("No XSRF-TOKEN cookie"));
    }

    /**
     * Adds the XSRF-TOKEN cookie and header that the CsrfTokenRepository
     * expects, as a browser would send after fetching the token.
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
}
