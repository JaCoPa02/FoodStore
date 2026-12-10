package com.ciiccstore.foodstore.staff;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.order.Order;
import com.ciiccstore.foodstore.order.OrderEventService;
import com.ciiccstore.foodstore.order.OrderRepository;
import com.ciiccstore.foodstore.order.OrderService;
import com.ciiccstore.foodstore.order.dto.OrderPageResponse;
import com.ciiccstore.foodstore.order.dto.OrderResponse;
import com.ciiccstore.foodstore.order.dto.PlaceOrderRequest;
import com.ciiccstore.foodstore.order.dto.PickupCodeResponse;
import com.ciiccstore.foodstore.staff.dto.StaffOrderRequest;
import com.ciiccstore.foodstore.staff.dto.StaffOrderResponse;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class StaffService {

    private final OrderRepository orderRepository;
    private final OrderService orderService;
    private final UserAccountRepository userAccountRepository;
    private final OrderEventService eventService;

    public StaffService(
            OrderRepository orderRepository,
            OrderService orderService,
            UserAccountRepository userAccountRepository,
            OrderEventService eventService
    ) {
        this.orderRepository = orderRepository;
        this.orderService = orderService;
        this.userAccountRepository = userAccountRepository;
        this.eventService = eventService;
    }

    /**
     * Resolves the authenticated staff member from the security context and
     * validates that they are authorized to act (STAFF or ADMIN).
     */
    private String currentStaffEmail() {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Authentication required."
            );
        }

        String email = authentication.getName();

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Staff account could not be identified."
            );
        }

        UserAccount account = userAccountRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Staff account not found."
                ));

        if (account.getRole() != AccountRole.STAFF
                && account.getRole() != AccountRole.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only staff accounts can perform this action."
            );
        }

        return email;
    }

    @Transactional(readOnly = true)
    public OrderPageResponse listAllOrders(int page, int size, String sort) {

        currentStaffEmail();

        Sort.Direction direction = "asc".equalsIgnoreCase(sort)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(direction, "createdAt").and(Sort.by(Sort.Direction.ASC, "id"))
        );
        Page<Order> orderPage = orderRepository.findAll(pageable);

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

    @Transactional(readOnly = true)
    public StaffOrderResponse getOrder(Long orderId) {

        currentStaffEmail();

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));
        return StaffOrderResponse.from(order);
    }

    @Transactional
    public StaffOrderResponse confirmOrder(Long orderId) {

        String staffEmail = currentStaffEmail();
        OrderResponse response = orderService.confirmOrder(orderId, staffEmail);

        // Notify all chefs that a new order is ready for the kitchen.
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));
        eventService.notifyOrderConfirmed(order);

        return StaffOrderResponse.from(response);
    }

    @Transactional
    public StaffOrderResponse cancelOrder(Long orderId, String reason) {

        if (reason == null || reason.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Cancellation reason is required."
            );
        }

        String staffEmail = currentStaffEmail();
        return StaffOrderResponse.from(
                orderService.cancelOrder(orderId, staffEmail, reason)
        );
    }

    @Transactional
    public StaffOrderResponse completePickup(Long orderId, String pickupCode) {

        if (pickupCode == null || pickupCode.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Pickup code is required."
            );
        }

        String staffEmail = currentStaffEmail();
        return StaffOrderResponse.from(
                orderService.verifyPickupCode(orderId, pickupCode, staffEmail)
        );
    }

    /**
     * Creates a new counter order on behalf of a walk-in customer.
     * The order is created with status {@code PENDING} and is not associated
     * with a customer account (guest checkout style, initiated by staff).
     */
    @Transactional
    public StaffOrderResponse createOrder(StaffOrderRequest request) {

        currentStaffEmail();

        PlaceOrderRequest placeRequest = new PlaceOrderRequest();
        placeRequest.setCustomerName(request.getCustomerName());
        placeRequest.setContactNumber(request.getContactNumber());
        placeRequest.setOrderType(request.getOrderType());
        placeRequest.setTableNumber(request.getTableNumber());
        placeRequest.setPaymentMethod(request.getPaymentMethod());
        placeRequest.setItems(request.getItems());
        // Staff-created orders are not tied to a guest session; guestId stays null.
        placeRequest.setGuestId(null);

        OrderResponse response = orderService.placeOrder(placeRequest, null);

        // Staff-created counter orders are auto-confirmed regardless of payment
        // method, so they go directly to the kitchen queue without staff
        // needing to accept them.
        OrderResponse confirmedResponse = orderService.confirmOrder(
                response.getId(),
                currentStaffEmail()
        );

        // Staff-created counter orders have no tracking token and no customer
        // account, so the customer cannot generate a pickup code themselves.
        // Issue one here so staff can hand it to the customer at pickup.
        PickupCodeResponse pickupResponse = orderService.generateStaffPickupCode(
                response.getId(),
                currentStaffEmail()
        );

        Order order = orderRepository.findById(response.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));

        return StaffOrderResponse.from(order, pickupResponse.getPickupCode());
    }
}
