package com.ciiccstore.foodstore.category;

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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;

@SpringBootTest
@ActiveProfiles("test")
class CategoryControllerTest {

    private static final String STAFF_EMAIL = "staff-category@example.com";
    private static final String CHEF_EMAIL = "chef-category@example.com";
    private static final String ADMIN_EMAIL = "admin-category@example.com";
    private static final String CUSTOMER_EMAIL = "customer-category@example.com";

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        categoryRepository.deleteAll();
        userAccountRepository.deleteAll();
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilter(springSecurityFilterChain)
                .build();
    }

    // ========================================================================
    // GET /api/categories
    // ========================================================================

    @Test
    void getCategoriesReturnsActiveCategoriesOnly() throws Exception {
        saveCategory("Bakery", "Fresh bread and pastries.", true);
        saveCategory("Clearance", null, false);

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Bakery"))
                .andExpect(jsonPath("$[0].description").value("Fresh bread and pastries."));
    }

    @Test
    void getCategoriesIsPublicAndReturnsEmptyListWhenNone() throws Exception {
        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    // ========================================================================
    // POST /api/categories
    // ========================================================================

    @Test
    void createCategoryRequiresAuthentication() throws Exception {
        String token = csrfToken();
        mockMvc.perform(post("/api/categories")
                        .cookie(new Cookie("XSRF-TOKEN", token))
                        .header("X-XSRF-TOKEN", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Deli\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createCategoryRejectedForCustomer() throws Exception {
        mockMvc.perform(withCsrf(
                post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Deli\"}"),
                customerSession(CUSTOMER_EMAIL)))
                .andExpect(status().isForbidden());
    }

    @Test
    void createCategorySucceedsForStaff() throws Exception {
        mockMvc.perform(withCsrf(
                post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bakery\",\"description\":\"Fresh bread.\"}"),
                staffSession(STAFF_EMAIL, AccountRole.STAFF)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.name").value("Bakery"))
                .andExpect(jsonPath("$.description").value("Fresh bread."));
    }

    @Test
    void createCategorySucceedsForChef() throws Exception {
        mockMvc.perform(withCsrf(
                post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Deli\"}"),
                staffSession(CHEF_EMAIL, AccountRole.CHEF)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Deli"));
    }

    @Test
    void createCategorySucceedsForAdmin() throws Exception {
        mockMvc.perform(withCsrf(
                post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Produce\"}"),
                staffSession(ADMIN_EMAIL, AccountRole.ADMIN)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Produce"));
    }

    @Test
    void createCategoryRejectsBlankName() throws Exception {
        mockMvc.perform(withCsrf(
                post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"   \"}"),
                staffSession(STAFF_EMAIL, AccountRole.STAFF)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists());
    }

    @Test
    void createCategoryRejectsNameTooLong() throws Exception {
        mockMvc.perform(withCsrf(
                post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + "x".repeat(101) + "\"}"),
                staffSession(STAFF_EMAIL, AccountRole.STAFF)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists());
    }

    @Test
    void createCategoryRejectsDuplicateName() throws Exception {
        saveCategory("Bakery", null, true);

        mockMvc.perform(withCsrf(
                post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"bakery\"}"),
                staffSession(STAFF_EMAIL, AccountRole.STAFF)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("A category with this name already exists."));
    }

    // ========================================================================
    // PUT /api/categories/{id}
    // ========================================================================

    @Test
    void updateCategorySucceeds() throws Exception {
        Category bakery = saveCategory("Bakery", "Fresh bread.", true);

        mockMvc.perform(withCsrf(
                put("/api/categories/" + bakery.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Pastry Shop\",\"description\":\"Cakes and cookies.\"}"),
                staffSession(STAFF_EMAIL, AccountRole.STAFF)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(bakery.getId().intValue()))
                .andExpect(jsonPath("$.name").value("Pastry Shop"))
                .andExpect(jsonPath("$.description").value("Cakes and cookies."));
    }

    @Test
    void updateCategoryRejectsUnknownId() throws Exception {
        mockMvc.perform(withCsrf(
                put("/api/categories/999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Deli\"}"),
                staffSession(STAFF_EMAIL, AccountRole.STAFF)))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateCategoryRejectsNameTooLong() throws Exception {
        Category bakery = saveCategory("Bakery", null, true);

        mockMvc.perform(withCsrf(
                put("/api/categories/" + bakery.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + "x".repeat(101) + "\"}"),
                staffSession(STAFF_EMAIL, AccountRole.STAFF)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists());
    }

    @Test
    void updateCategoryRejectsDuplicateName() throws Exception {
        saveCategory("Bakery", null, true);
        Category deli = saveCategory("Deli", null, true);

        mockMvc.perform(withCsrf(
                put("/api/categories/" + deli.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"bakery\"}"),
                staffSession(STAFF_EMAIL, AccountRole.STAFF)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("A category with this name already exists."));
    }

    // ========================================================================
    // HELPERS
    // ========================================================================

    private Category saveCategory(String name, String description, Boolean active) {
        Category category = new Category();
        category.setName(name);
        category.setDescription(description);
        category.setActive(active);
        return categoryRepository.saveAndFlush(category);
    }

    private MockHttpSession staffSession(String email, AccountRole role) {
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
                        List.of(() -> "ROLE_" + role.name())
                )
        );
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                context
        );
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
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                context
        );
        return session;
    }

    /**
     * Adds the XSRF-TOKEN cookie and header that the CsrfTokenRepository
     * expects, as a browser would send after fetching the CSRF token.
     */
    /**
     * Fetches the XSRF-TOKEN cookie that the cookie-based CSRF repository
     * issues on GET responses, as a browser would.
     */
    private String csrfToken() throws Exception {
        return java.util.Arrays.stream(mockMvc.perform(get("/api/categories"))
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
     * expects, as a browser would send after fetching the CSRF token.
     */
    private MockHttpServletRequestBuilder withCsrf(
            MockHttpServletRequestBuilder request,
            MockHttpSession session
    ) throws Exception {

        String token = csrfToken();

        return request
                .cookie(new Cookie("XSRF-TOKEN", token))
                .header("X-XSRF-TOKEN", token)
                .session(session);
    }
}
