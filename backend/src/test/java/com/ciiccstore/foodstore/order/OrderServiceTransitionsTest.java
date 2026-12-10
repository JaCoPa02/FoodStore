package com.ciiccstore.foodstore.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.order.dto.OrderResponse;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.AopTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;

/**
 * Tests the staff/chef order status transitions in {@link OrderService}:
 * confirm, start preparation, mark ready, cancel and pickup-code verification.
 * <p>
 * The real order beans are used; audit events are written to stdout and are
 * not asserted here.
 */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class OrderServiceTransitionsTest {

    private static final String STAFF_EMAIL = "staff@example.com";
    private static final String CHEF_EMAIL = "chef@example.com";
    private static final String CUSTOMER_EMAIL = "customer@example.com";
    private static final String PICKUP_CODE = "123456";

    @Autowired
    private OrderService orderService;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private UserAccountRepository userAccountRepository;


    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private EntityManager entityManager;

    // A TransactionTemplate that runs in its own transaction (REQUIRES_NEW),
    // committing its data independently of the @Transactional test transaction
    // (which rolls back after each test). Committed data is visible to the
    // service's recordFailedPickupAttempt, which runs in yet another
    // REQUIRES_NEW transaction and must see the order.
    private TransactionTemplate requiresNew() {
        TransactionTemplate template = new TransactionTemplate(transactionManager);
        template.setPropagationBehavior(org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        return template;
    }

    @Test
    void confirmOrderMovesPendingToConfirmed() {
        Order order = saveOrder(OrderStatus.PENDING, customer());

        OrderResponse response = orderService.confirmOrder(order.getId(), STAFF_EMAIL);

        assertThat(response.getStatus()).isEqualTo(OrderStatus.CONFIRMED);
        assertThat(response.getOrderCode()).isEqualTo(order.getOrderCode());
        assertThat(orderRepository.findById(order.getId()).get().getStatus())
                .isEqualTo(OrderStatus.CONFIRMED);
    }

    @Test
    void confirmOrderRejectsNonPendingOrder() {
        Order order = saveOrder(OrderStatus.CONFIRMED, null);

        Throwable thrown = catchThrowable(() -> orderService.confirmOrder(order.getId(), STAFF_EMAIL));
        assertThat(thrown).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) thrown).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void startPreparationMovesConfirmedToPreparing() {
        Order order = saveOrder(OrderStatus.CONFIRMED, null);

        OrderResponse response = orderService.startPreparation(order.getId(), CHEF_EMAIL);

        assertThat(response.getStatus()).isEqualTo(OrderStatus.PREPARING);
    }

    @Test
    void startPreparationRejectsNonConfirmedOrder() {
        Order order = saveOrder(OrderStatus.PENDING, null);

        Throwable thrown = catchThrowable(() -> orderService.startPreparation(order.getId(), CHEF_EMAIL));
        assertThat(thrown).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) thrown).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void markReadyMovesPreparingToReady() {
        Order order = saveOrder(OrderStatus.PREPARING, null);
        order.setPreparedByChef(CHEF_EMAIL);
        orderRepository.saveAndFlush(order);

        OrderResponse response = orderService.markReady(order.getId(), CHEF_EMAIL);

        assertThat(response.getStatus()).isEqualTo(OrderStatus.READY);

        Order refreshed = orderRepository.findById(order.getId()).get();
        assertThat(refreshed.getStatus()).isEqualTo(OrderStatus.READY);
        assertThat(refreshed.getPreparedByChef()).isNull();
    }

    @Test
    void markReadyRejectsNonPreparingOrder() {
        Order order = saveOrder(OrderStatus.CONFIRMED, null);

        Throwable thrown = catchThrowable(() -> orderService.markReady(order.getId(), CHEF_EMAIL));
        assertThat(thrown).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) thrown).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void cancelOrderCancelsPendingAndConfirmed() {
        Order pending = saveOrder(OrderStatus.PENDING, null);
        Order confirmed = saveOrder(OrderStatus.CONFIRMED, null);

        assertThat(orderService.cancelOrder(pending.getId(), STAFF_EMAIL, "customer request")
                .getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(orderService.cancelOrder(confirmed.getId(), STAFF_EMAIL, "out of stock")
                .getStatus()).isEqualTo(OrderStatus.CANCELLED);
    }

    @Test
    void cancelOrderRejectsPreparingReadyCompletedAndCancelled() {
        for (OrderStatus status : new OrderStatus[] {
                OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.COMPLETED, OrderStatus.CANCELLED
        }) {
            Order order = saveOrder(status, null);

            Throwable thrown = catchThrowable(() -> orderService.cancelOrder(
                    order.getId(), STAFF_EMAIL, "reason"
            ));
            assertThat(thrown).isInstanceOf(ResponseStatusException.class);
            assertThat(((ResponseStatusException) thrown).getStatusCode())
                    .isEqualTo(HttpStatus.CONFLICT);
        }
    }

    @Test
    void verifyPickupCodeCompletesReadyOrderForItsCustomer() {
        UserAccount customer = customer();
        Order order = saveReadyOrder(customer, PICKUP_CODE);

        OrderResponse response =
                orderService.verifyPickupCode(order.getOrderCode(), PICKUP_CODE, customer.getEmail());

        assertThat(response.getStatus()).isEqualTo(OrderStatus.COMPLETED);

        Order refreshed = orderRepository.findById(order.getId()).get();
        assertThat(refreshed.getStatus()).isEqualTo(OrderStatus.COMPLETED);
        assertThat(refreshed.isPickupCodeVerified()).isTrue();
    }

    @Test
    void verifyPickupCodeRejectsWrongCustomer() {
        UserAccount customer = customer();
        Order order = saveReadyOrder(customer, PICKUP_CODE);

        Throwable thrown = catchThrowable(() -> orderService.verifyPickupCode(
                order.getOrderCode(), PICKUP_CODE, "someone-else@example.com"
        ));
        assertThat(thrown).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) thrown).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void verifyPickupCodeRejectsNonReadyOrder() {
        Order order = saveOrder(OrderStatus.CONFIRMED, customer());

        Throwable thrown = catchThrowable(() -> orderService.verifyPickupCode(
                order.getOrderCode(), PICKUP_CODE, CUSTOMER_EMAIL
        ));
        assertThat(thrown).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) thrown).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void verifyPickupCodeRejectsExpiredCode() {
        UserAccount customer = customer();
        Order order = saveReadyOrder(customer, PICKUP_CODE);
        order.setPickupCodeExpiresAt(LocalDateTime.now().minusMinutes(1));
        orderRepository.save(order);

        Throwable thrown = catchThrowable(() -> orderService.verifyPickupCode(
                order.getOrderCode(), PICKUP_CODE, customer.getEmail()
        ));
        assertThat(thrown).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) thrown).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void verifyPickupCodeIncrementsAttemptsOnInvalidCodeAndLocksOut() {
        UserAccount customer = customer();
        Order order = saveReadyOrder(customer, PICKUP_CODE);
        // Call through the raw target so verification runs without the CGLIB
        // proxy's transaction interceptor (which would join the test's
        // rolled-back transaction instead of observing the committed order).
        OrderService target = AopTestUtils.getTargetObject(orderService);

        String orderCode = order.getOrderCode().trim().toUpperCase();

        for (int attempt = 1; attempt <= 5; attempt++) {
            Throwable thrown = catchThrowable(() -> target.verifyPickupCode(
                    orderCode, "000000", customer.getEmail()
            ));
            assertThat(thrown).isInstanceOf(ResponseStatusException.class);
            assertThat(((ResponseStatusException) thrown).getStatusCode())
                    .isEqualTo(HttpStatus.FORBIDDEN);
            // Clear the persistence context: recordFailedPickupAttempt commits
            // the increment in its own REQUIRES_NEW transaction, so we must
            // re-read from the database rather than the first-level cache.
            entityManager.clear();
            assertThat(orderRepository.findById(order.getId()).get().getPickupCodeAttempts())
                    .isEqualTo(attempt);
        }

        // Fifth failure exhausted the attempts: the order is locked, even for the right code.
        Throwable thrown = catchThrowable(() -> target.verifyPickupCode(
                order.getOrderCode(), PICKUP_CODE, customer.getEmail()
        ));
        assertThat(thrown).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) thrown).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(orderRepository.findById(order.getId()).get().getPickupCodeAttempts()).isEqualTo(5);
    }

    @Test
    void verifyPickupCodeRejectsUnknownOrder() {
        Throwable thrown = catchThrowable(() -> orderService.verifyPickupCode(
                "FS-NOPE", PICKUP_CODE, CUSTOMER_EMAIL
        ));
        assertThat(thrown).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) thrown).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    // ========================================================================
    // HELPERS
    // ========================================================================

    private UserAccount customer() {
        // Commit the customer in its own transaction so it is visible to the
        // service's REQUIRES_NEW recordFailedPickupAttempt transaction.
        return requiresNew().execute(status -> {
            UserAccount account = new UserAccount();
            account.setFullName("Test Customer");
            account.setEmail("customer-" + UUID.randomUUID() + "@example.com");
            account.setPassword("password");
            account.setRole(AccountRole.CUSTOMER);
            account.setEnabled(true);
            account.setEmailVerified(true);
            return userAccountRepository.saveAndFlush(account);
        });
    }

    private Order saveOrder(OrderStatus status, UserAccount customer) {
        Order order = new Order();
        order.setOrderCode("FS-TEST-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        order.setCustomerName("Test Customer");
        order.setCustomer(customer);
        order.setOrderType(OrderType.TAKEOUT);
        order.setPaymentMethod(PaymentMethod.CASH);
        order.setSubtotal(BigDecimal.TEN);
        order.setTotal(BigDecimal.TEN);
        order.setStatus(status);
        return orderRepository.saveAndFlush(order);
    }

    private Order saveReadyOrder(UserAccount customer, String code) {
        // Commit the ready order in its own transaction so it is visible to the
        // service's REQUIRES_NEW recordFailedPickupAttempt transaction.
        return requiresNew().execute(status -> {
            Order order = saveOrder(OrderStatus.READY, customer);
            order.setPickupCodeHash(hash(code));
            order.setPickupCodeExpiresAt(LocalDateTime.now().plusMinutes(15));
            order.setPickupCodeVerified(false);
            order.setPickupCodeAttempts(0);
            return orderRepository.saveAndFlush(order);
        });
    }

    private String hash(String code) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return Base64.getEncoder().encodeToString(
                    digest.digest(code.getBytes(java.nio.charset.StandardCharsets.UTF_8))
            );
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to hash test code.", exception);
        }
    }
}
