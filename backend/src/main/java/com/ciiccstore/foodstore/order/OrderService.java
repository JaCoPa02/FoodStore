package com.ciiccstore.foodstore.order;

import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.order.dto.OrderItemRequest;
import com.ciiccstore.foodstore.order.dto.OrderPageResponse;
import com.ciiccstore.foodstore.order.dto.OrderResponse;
import com.ciiccstore.foodstore.order.dto.OrderTrackingResponse;
import com.ciiccstore.foodstore.order.dto.PlaceOrderRequest;
import com.ciiccstore.foodstore.order.dto.PickupCodeResponse;
import com.ciiccstore.foodstore.order.OrderEventService;

import com.ciiccstore.foodstore.product.BundleItem;
import com.ciiccstore.foodstore.product.Product;
import com.ciiccstore.foodstore.product.ProductRepository;
import com.ciiccstore.foodstore.product.ProductType;
import com.ciiccstore.foodstore.security.SecurityAuditService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final TrackingTokenService trackingTokenService;
    private final SecurityAuditService auditService;
    private final OrderEventService eventService;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    // Maximum failed pickup-code verification attempts before the order is locked.
    private static final int MAX_PICKUP_ATTEMPTS = 5;

    // Self-injection: lets recordFailedPickupAttempt run in its own transaction
    // (Propagation.REQUIRES_NEW) so a failed attempt is persisted even when the
    // enclosing verification transaction rolls back on the exception.
    // @Lazy resolves OrderService on first call instead of at bean-creation
    // time, avoiding a self-reference circular dependency.
    @Lazy
    @Autowired
    private OrderService self;

    public OrderService(
            OrderRepository orderRepository,
            ProductRepository productRepository,
            TrackingTokenService trackingTokenService,
            SecurityAuditService auditService,
            OrderEventService eventService
    ) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.trackingTokenService = trackingTokenService;
        this.auditService = auditService;
        this.eventService = eventService;
    }

    // Existing guest checkout remains supported.
    @Transactional
    public OrderResponse placeOrder(PlaceOrderRequest request) {
        return placeOrder(request, null);
    }

    // Checkout for guests and authenticated customers.
    @Transactional
    public OrderResponse placeOrder(
            PlaceOrderRequest request,
            UserAccount customer
    ) {

        validateOrderDetails(request);

        Order order = new Order();

        order.setOrderCode(generateOrderCode());
        order.setGuestId(request.getGuestId());
        order.setCustomerName(request.getCustomerName().trim());

        // Associate the order with the authenticated customer, if present.
        order.setCustomer(customer);

        // Generate a tracking token only for guest orders.
        String trackingToken = null;

        if (customer == null) {
            trackingToken = trackingTokenService.generateToken();

            order.setTrackingTokenHash(
                    trackingTokenService.hashToken(trackingToken)
            );
        }

        String contactNumber = request.getContactNumber();

        if (contactNumber == null || contactNumber.isBlank()) {
            order.setContactNumber(null);
        } else {
            order.setContactNumber(contactNumber.trim());
        }

        order.setOrderType(request.getOrderType());
        order.setPaymentMethod(request.getPaymentMethod());

        // E-wallet orders with a verified demo payment are auto-confirmed and
        // go straight to the kitchen queue without needing staff acceptance.
        if (request.getPaymentMethod() == PaymentMethod.EWALLET
                && Boolean.TRUE.equals(request.isPaymentVerified())) {
            order.setStatus(OrderStatus.CONFIRMED);
        }

        if (request.getOrderType() == OrderType.DINE_IN) {
            order.setTableNumber(request.getTableNumber().trim());
        } else {
            order.setTableNumber(null);
        }

        BigDecimal subtotal = BigDecimal.ZERO;

        for (OrderItemRequest itemRequest : request.getItems()) {

            if (itemRequest == null
                    || itemRequest.getProductId() == null
                    || itemRequest.getQuantity() == null
                    || itemRequest.getQuantity() < 1) {

                throw new IllegalArgumentException(
                        "Invalid product or quantity in order."
                );
            }

            Product product = productRepository
                    .findById(itemRequest.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Product not found: "
                                    + itemRequest.getProductId()
                    ));

            if (!Boolean.TRUE.equals(product.getAvailable())) {
                throw new IllegalArgumentException(
                        product.getName() + " is currently unavailable."
                );
            }

            int quantity = itemRequest.getQuantity();

            BigDecimal unitPrice = product.getPrice();

            BigDecimal lineTotal = unitPrice.multiply(
                    BigDecimal.valueOf(quantity)
            );

            OrderItem orderItem = new OrderItem();

            orderItem.setProduct(product);
            orderItem.setProductName(product.getName());
            orderItem.setImageUrl(product.getImageUrl());
            orderItem.setUnitPrice(unitPrice);
            orderItem.setQuantity(quantity);
            orderItem.setLineTotal(lineTotal);

            // Save bundle contents as a historical snapshot.
            if (product.getType() == ProductType.BUNDLE) {

                if (product.getBundleItems() == null
                        || product.getBundleItems().isEmpty()) {

                    throw new IllegalArgumentException(
                            "Bundle has no items: " + product.getName()
                    );
                }

                for (BundleItem bundleItem : product.getBundleItems()) {

                    Product componentProduct = bundleItem.getItem();

                    if (componentProduct == null) {
                        throw new IllegalArgumentException(
                                "Bundle contains an invalid product."
                        );
                    }

                    if (!Boolean.TRUE.equals(
                            componentProduct.getAvailable()
                    )) {
                        throw new IllegalArgumentException(
                                componentProduct.getName()
                                        + " inside "
                                        + product.getName()
                                        + " is unavailable."
                        );
                    }

                    OrderItemComponent component =
                            new OrderItemComponent();

                    component.setProductId(componentProduct.getId());
                    component.setProductName(componentProduct.getName());
                    component.setQuantityPerBundle(
                            bundleItem.getQuantity()
                    );

                    orderItem.addComponent(component);
                }
            }

            order.addItem(orderItem);

            subtotal = subtotal.add(lineTotal);
        }

        // No tax or delivery fee in the current demo.
        order.setSubtotal(subtotal);
        order.setTotal(subtotal);

        // Save the order and its related items.
        Order savedOrder = orderRepository.save(order);

        // Notify subscribers (staff and the order owner) that a new order exists.
        eventService.notifyNewOrder(savedOrder);

        // Return the raw token once, only for guest checkout.
        return OrderResponse.from(savedOrder, trackingToken);
    }

    @Transactional(readOnly = true)
    public List<OrderTrackingResponse> getCustomerOrders(Long customerId) {

        return orderRepository
                .findAllByCustomer_IdOrderByCreatedAtDesc(customerId)
                .stream()
                .map(OrderTrackingResponse::from)
                .toList();
    }

    /**
     * Paginated customer orders, newest first by default.
     * {@code sort} accepts "asc" or "desc" (defaults to descending).
     */
    @Transactional(readOnly = true)
    public OrderPageResponse getCustomerOrdersPaginated(
            Long customerId,
            int page,
            int size,
            String sort
    ) {
        Pageable pageable = orderPageable(page, size, sort, true);
        Page<Order> orderPage = orderRepository.findByCustomer_Id(customerId, pageable);
        return toOrderPageResponse(orderPage);
    }

    /**
     * Paginated guest orders (orders with a guestId and no associated
     * customer), newest first by default.
     * {@code sort} accepts "asc" or "desc" (defaults to descending).
     */
    @Transactional(readOnly = true)
    public OrderPageResponse getGuestOrdersPaginated(
            String guestId,
            int page,
            int size,
            String sort
    ) {
        Pageable pageable = orderPageable(page, size, sort, true);
        Page<Order> orderPage =
                orderRepository.findByGuestIdAndCustomerIsNull(guestId, pageable);
        return toOrderPageResponse(orderPage);
    }

    /**
     * Paginated kitchen queue: CONFIRMED and PREPARING orders, oldest first
     * by default.
     * {@code sort} accepts "asc" or "desc" (defaults to ascending).
     */
    @Transactional(readOnly = true)
    public OrderPageResponse getKitchenQueuePaginated(int page, int size, String sort) {
        Pageable pageable = orderPageable(page, size, sort, false);
        Page<Order> queuePage = orderRepository.findByStatusIn(
                List.of(OrderStatus.CONFIRMED, OrderStatus.PREPARING),
                pageable
        );
        return toOrderPageResponse(queuePage);
    }

    /**
     * Builds a pageable sorted by createdAt (then id as tie-breaker).
     * {@code defaultDesc} applies when {@code sort} is not "asc".
     */
    private Pageable orderPageable(int page, int size, String sort, boolean defaultDesc) {
        Sort.Direction direction = "asc".equalsIgnoreCase(sort)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        if (sort == null) {
            direction = defaultDesc ? Sort.Direction.DESC : Sort.Direction.ASC;
        }
        return PageRequest.of(
                page,
                size,
                Sort.by(direction, "createdAt").and(Sort.by(Sort.Direction.ASC, "id"))
        );
    }

    /**
     * Converts a page of orders into a paginated order response.
     */
    private OrderPageResponse toOrderPageResponse(Page<Order> orderPage) {
        List<OrderResponse> content = orderPage.getContent()
                .stream()
                .map(order -> OrderResponse.from(order, null))
                .toList();

        return new OrderPageResponse(
                content,
                orderPage.getNumber(),
                orderPage.getSize(),
                orderPage.getTotalElements(),
                orderPage.getTotalPages(),
                orderPage.hasNext(),
                orderPage.hasPrevious()
        );
    }

    // Retrieve one order using its order code.
    @Transactional(readOnly = true)
    public OrderTrackingResponse getOrderForTracking(
            String orderCode,
            String trackingToken
    ) {

        if (orderCode == null || orderCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Please enter your order code."
            );
        }

        if (trackingToken == null || trackingToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Order not found or tracking credentials are invalid."
            );
        }

        String normalizedOrderCode = orderCode.trim().toUpperCase();

        String trackingTokenHash =
                trackingTokenService.hashToken(trackingToken);

        Order order = orderRepository
                .findByOrderCodeAndTrackingTokenHash(
                        normalizedOrderCode,
                        trackingTokenHash
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found or tracking credentials are invalid."
                ));

        return OrderTrackingResponse.from(order);
    }

    // ========================================================================
    // STAFF / CHEF ORDER STATUS TRANSITIONS
    // ========================================================================

    /**
     * Staff confirms a PENDING order, moving it to CONFIRMED.
     */
    @Transactional
    public OrderResponse confirmOrder(Long orderId, String staffEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only PENDING orders can be confirmed. Current status: "
                            + order.getStatus()
            );
        }

        order.setStatus(OrderStatus.CONFIRMED);
        Order saved = orderRepository.save(order);

        auditService.orderConfirmed(staffEmail, saved.getOrderCode());
        eventService.notifyOrderStatusChanged(saved);

        return OrderResponse.from(saved, null);
    }

    /**
     * Chef starts preparing a CONFIRMED order, moving it to PREPARING.
     * The first chef to accept becomes the owning chef — only that chef can
     * later advance the order to READY. Other chefs are blocked to avoid
     * conflicts.
     */
    @Transactional
    public OrderResponse startPreparation(Long orderId, String chefEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        // If already PREPARING, another chef has already accepted this order.
        if (order.getStatus() == OrderStatus.PREPARING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order is already being prepared by another chef."
            );
        }

        if (order.getStatus() != OrderStatus.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only CONFIRMED orders can start preparation. Current status: "
                            + order.getStatus()
            );
        }

        order.setStatus(OrderStatus.PREPARING);
        order.setPreparedByChef(chefEmail);
        Order saved = orderRepository.save(order);

        auditService.preparationStarted(chefEmail, saved.getOrderCode());
        eventService.notifyOrderStatusChanged(saved);

        return OrderResponse.from(saved, null);
    }

    /**
     * Chef marks a PREPARING order as READY.
     * Only the chef who accepted the order (set in startPreparation) can
     * advance it — other chefs are blocked to avoid conflicts.
     * No pickup code is generated here — the customer generates their own
     * 6-digit pickup code once the order is READY, via
     * {@link #generatePickupCode(String, String, String)}.
     */
    @Transactional
    public OrderResponse markReady(Long orderId, String chefEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        if (order.getStatus() != OrderStatus.PREPARING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only PREPARING orders can be marked ready. Current status: "
                            + order.getStatus()
            );
        }

        // Only the chef who started preparation can advance this order.
        if (order.getPreparedByChef() == null
                || !order.getPreparedByChef().equalsIgnoreCase(chefEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the chef who accepted this order can mark it ready."
            );
        }

        order.setStatus(OrderStatus.READY);
        order.setPreparedByChef(null);

        // Clear any previously issued pickup code so the customer generates a
        // fresh one. Staff-created counter orders (no customer, no guestId)
        // keep their staff-issued pickup code so staff can hand it to the
        // customer at pickup.
        if (!(order.getCustomer() == null && order.getGuestId() == null)) {
            order.setPickupCode(null);
            order.setPickupCodeHash(null);
            order.setPickupCodeExpiresAt(null);
            order.setPickupCodeVerified(false);
            order.setPickupCodeAttempts(0);
        }

        Order saved = orderRepository.save(order);

        auditService.orderReady(chefEmail, saved.getOrderCode());
        eventService.notifyOrderStatusChanged(saved);

        return OrderResponse.from(saved, null);
    }

    /**
     * Customer/guest generates a 6-digit pickup code for their READY order.
     * Only the rightful owner can generate the code:
     *   - Authenticated customers must match the order's customer email.
     *   - Guests must supply a valid tracking token for the order.
     * The raw code is returned to the caller so they can present it to staff.
     */
    @Transactional
    public PickupCodeResponse generatePickupCode(
            String orderCode,
            String trackingToken,
            String customerEmail
    ) {
        Order order = orderRepository.findByOrderCode(orderCode.trim().toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        if (order.getStatus() != OrderStatus.READY) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order is not ready for pickup. Current status: " + order.getStatus()
            );
        }

        // Ownership check: only the rightful owner can generate the code.
        // An authenticated customer must match the order's customer email.
        // A guest must supply a valid tracking token — this works regardless
        // of whether the order has since been associated with a customer
        // account via guest-data sync, since the tracking token is the
        // guest's original proof of ownership.
        boolean isAuthenticatedCustomer =
                order.getCustomer() != null
                && customerEmail != null
                && order.getCustomer().getEmail().equalsIgnoreCase(customerEmail);

        boolean isGuestOwner =
                trackingToken != null
                && order.getTrackingTokenHash() != null
                && trackingTokenService.matches(trackingToken, order.getTrackingTokenHash());

        if (!isAuthenticatedCustomer && !isGuestOwner) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not own this order."
            );
        }

        // If a pickup code already exists and hasn't expired, re-issue the same
        // code instead of generating a new one. The raw code is stored alongside
        // its hash so it can be returned to the owner on re-generation.
        if (order.getPickupCode() != null
                && order.getPickupCodeHash() != null
                && order.getPickupCodeExpiresAt() != null
                && LocalDateTime.now().isBefore(order.getPickupCodeExpiresAt())) {

            return new PickupCodeResponse(
                    order.getPickupCode(),
                    order.getPickupCodeExpiresAt()
            );
        }

        String code = generatePickupCode();
        String codeHash = hashPickupCode(code);

        order.setPickupCode(code);
        order.setPickupCodeHash(codeHash);
        order.setPickupCodeExpiresAt(LocalDateTime.now().plusMinutes(15));
        order.setPickupCodeVerified(false);
        order.setPickupCodeAttempts(0);

        Order saved = orderRepository.save(order);

        return new PickupCodeResponse(code, saved.getPickupCodeExpiresAt());
    }

    /**
     * Issues a 6-digit pickup code for a staff-created counter order.
     * Unlike {@link #generatePickupCode(String, String, String)}, this does not
     * require the order to be READY and performs no customer-ownership check:
     * the customer cannot generate their own code (no tracking token, no
     * customer account), so the staff member issues it and hands it to the
     * customer in person at the counter. The code survives the READY transition
     * so it can be verified at pickup via
     * {@link #verifyPickupCode(Long, String, String)}.
     */
    @Transactional
    public PickupCodeResponse generateStaffPickupCode(Long orderId, String staffEmail) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        // Only staff-created counter orders qualify: no customer account and
        // no guestId means the customer cannot generate their own code.
        if (order.getCustomer() != null || order.getGuestId() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Pickup code can only be issued for staff-created counter orders."
            );
        }

        // Re-issue an existing unexpired code instead of generating a new one.
        if (order.getPickupCode() != null
                && order.getPickupCodeHash() != null
                && order.getPickupCodeExpiresAt() != null
                && LocalDateTime.now().isBefore(order.getPickupCodeExpiresAt())) {

            return new PickupCodeResponse(
                    order.getPickupCode(),
                    order.getPickupCodeExpiresAt()
            );
        }

        String code = generatePickupCode();
        String codeHash = hashPickupCode(code);

        order.setPickupCode(code);
        order.setPickupCodeHash(codeHash);
        order.setPickupCodeExpiresAt(LocalDateTime.now().plusMinutes(15));
        order.setPickupCodeVerified(false);
        order.setPickupCodeAttempts(0);

        Order saved = orderRepository.save(order);

        return new PickupCodeResponse(code, saved.getPickupCodeExpiresAt());
    }

    /**
     * Staff cancels a PENDING or CONFIRMED order, moving it to CANCELLED.
     */
    @Transactional
    public OrderResponse cancelOrder(Long orderId, String staffEmail, String reason) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        if (order.getStatus() == OrderStatus.PREPARING
                || order.getStatus() == OrderStatus.READY
                || order.getStatus() == OrderStatus.COMPLETED
                || order.getStatus() == OrderStatus.CANCELLED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order cannot be cancelled in status: " + order.getStatus()
            );
        }

        order.setStatus(OrderStatus.CANCELLED);
        order.setPreparedByChef(null);
        Order saved = orderRepository.save(order);

        auditService.orderCancelled(staffEmail, saved.getOrderCode(), reason);
        eventService.notifyOrderStatusChanged(saved);

        return OrderResponse.from(saved, null);
    }

    /**
     * Customer verifies the 6-digit pickup code for their READY order.
     * On success, the order moves to COMPLETED and the code is marked used.
     */
    @Transactional
    public OrderResponse verifyPickupCode(
            String orderCode,
            String code,
            String customerEmail
    ) {
        Order order = orderRepository.findByOrderCode(orderCode.trim().toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        if (order.getStatus() != OrderStatus.READY) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order is not ready for pickup. Current status: "
                            + order.getStatus()
            );
        }

        // Verify the customer owns this order.
        if (order.getCustomer() == null
                || !order.getCustomer().getEmail()
                .equalsIgnoreCase(customerEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You do not own this order."
            );
        }

        // Load the most recent unused pickup code for this order.
        // Stored on the Order entity directly (pickupCodeHash / expiresAt).
        String storedHash = order.getPickupCodeHash();
        LocalDateTime expiresAt = order.getPickupCodeExpiresAt();

        if (storedHash == null || expiresAt == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No pickup code has been issued for this order."
            );
        }

        if (LocalDateTime.now().isAfter(expiresAt)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The pickup code has expired."
            );
        }

        if (order.getPickupCodeAttempts() >= MAX_PICKUP_ATTEMPTS) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Too many failed pickup code attempts. The order is locked."
            );
        }

        if (order.isPickupCodeVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The pickup code has already been used."
            );
        }

        // Hash the supplied code and compare.
        String suppliedHash = hashPickupCode(code);

        if (!java.security.MessageDigest.isEqual(
                storedHash.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                suppliedHash.getBytes(java.nio.charset.StandardCharsets.UTF_8)
        )) {
            // Persist the failed attempt before throwing: the verification
            // transaction rolls back on the exception, so an inline save would
            // be undone. This runs in its own transaction (REQUIRES_NEW).
            self.recordFailedPickupAttempt(order);
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Invalid pickup code."
            );
        }

        // Code verified — mark order as completed.
        order.setPickupCodeVerified(true);
        order.setStatus(OrderStatus.COMPLETED);
        order.setPreparedByChef(null);
        Order saved = orderRepository.save(order);

        auditService.pickupVerified(customerEmail, saved.getOrderCode());
        eventService.notifyOrderStatusChanged(saved);

        return OrderResponse.from(saved, null);
    }

    /**
     * Staff verifies the 6-digit pickup code presented by the customer for a
     * READY order and completes the handoff (READY -> COMPLETED). Unlike
     * verifyPickupCode(String, String, String), this performs no
     * customer-ownership check: the staff member confirms the customer
     * presented the code in person.
     */
    @Transactional
    public OrderResponse verifyPickupCode(
            Long orderId,
            String code,
            String staffEmail
    ) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        if (order.getStatus() != OrderStatus.READY) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order is not ready for pickup. Current status: "
                            + order.getStatus()
            );
        }

        String storedHash = order.getPickupCodeHash();
        LocalDateTime expiresAt = order.getPickupCodeExpiresAt();

        if (storedHash == null || expiresAt == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No pickup code has been issued for this order."
            );
        }

        if (LocalDateTime.now().isAfter(expiresAt)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The pickup code has expired."
            );
        }

        if (order.getPickupCodeAttempts() >= MAX_PICKUP_ATTEMPTS) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Too many failed pickup code attempts. The order is locked."
            );
        }

        if (order.isPickupCodeVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The pickup code has already been used."
            );
        }

        String suppliedHash = hashPickupCode(code);

        if (!java.security.MessageDigest.isEqual(
                storedHash.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                suppliedHash.getBytes(java.nio.charset.StandardCharsets.UTF_8)
        )) {
            self.recordFailedPickupAttempt(order);
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Invalid pickup code."
            );
        }

        // Code verified by staff — mark the order as completed.
        order.setPickupCodeVerified(true);
        order.setStatus(OrderStatus.COMPLETED);
        order.setPreparedByChef(null);
        Order saved = orderRepository.save(order);

        auditService.pickupVerified(staffEmail, saved.getOrderCode());
        eventService.notifyOrderStatusChanged(saved);

        return OrderResponse.from(saved, null);
    }

    /**
     * Records a failed pickup-code attempt in its own transaction so the
     * counter survives the rollback of the failed verification transaction.
     * <p>
     * The order is re-loaded fresh in this dedicated transaction: merging an
     * entity that is managed by another persistence context (the caller's)
     * across the {@code REQUIRES_NEW} boundary would raise an
     * {@code OptimisticLockingFailureException}.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    void recordFailedPickupAttempt(Order order) {
        Order fresh = orderRepository
                .findById(order.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));
        fresh.setPickupCodeAttempts(fresh.getPickupCodeAttempts() + 1);
        orderRepository.save(fresh);
    }

    // ========================================================================
    // PRIVATE HELPERS
    // ========================================================================

    private void validateOrderDetails(PlaceOrderRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Order request cannot be empty."
            );
        }

        if (request.getOrderType() == null) {
            throw new IllegalArgumentException(
                    "Please select an order type."
            );
        }

        if (request.getPaymentMethod() == null) {
            throw new IllegalArgumentException(
                    "Please select a payment method."
            );
        }

        if (request.getItems() == null
                || request.getItems().isEmpty()) {

            throw new IllegalArgumentException(
                    "Your cart is empty."
            );
        }

        if (request.getOrderType() == OrderType.DINE_IN) {

            if (request.getTableNumber() == null
                    || request.getTableNumber().isBlank()) {

                throw new IllegalArgumentException(
                        "Table number is required for dine-in."
                );
            }
        }
    }

    private String generateOrderCode() {

        String orderCode;

        do {
            orderCode = "FS-" + UUID.randomUUID()
                    .toString()
                    .replace("-", "")
                    .substring(0, 12)
                    .toUpperCase();

        } while (orderRepository.existsByOrderCode(orderCode));

        return orderCode;
    }

    /**
     * Generates a 6-digit zero-padded numeric pickup code.
     */
    private String generatePickupCode() {
        int code = SECURE_RANDOM.nextInt(1_000_000);
        return String.format("%06d", code);
    }

    /**
     * Hashes a pickup code using SHA-256 + Base64 (same scheme as verification
     * codes and tracking tokens).
     */
    private String hashPickupCode(String code) {
        try {
            java.security.MessageDigest digest =
                    java.security.MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(
                    code.getBytes(java.nio.charset.StandardCharsets.UTF_8)
            );
            return java.util.Base64.getEncoder().encodeToString(hash);
        } catch (Exception exception) {
            throw new IllegalStateException(
                    "Unable to hash pickup code.", exception
            );
        }
    }
}
