package com.ciiccstore.foodstore.order;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.guest.service.GuestSessionService;
import com.ciiccstore.foodstore.order.dto.OrderPageResponse;
import com.ciiccstore.foodstore.order.dto.OrderResponse;
import com.ciiccstore.foodstore.order.dto.OrderTrackingResponse;
import com.ciiccstore.foodstore.order.dto.PlaceOrderRequest;
import com.ciiccstore.foodstore.order.dto.PickupCodeResponse;

import jakarta.validation.Valid;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final UserAccountRepository userAccountRepository;
    private final GuestSessionService guestSessionService;

    public OrderController(
            OrderService orderService,
            UserAccountRepository userAccountRepository,
            GuestSessionService guestSessionService
    ) {
        this.orderService = orderService;
        this.userAccountRepository = userAccountRepository;
        this.guestSessionService = guestSessionService;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @Valid @RequestBody PlaceOrderRequest request,
            @CookieValue(
                    name = GuestSessionService.COOKIE_NAME,
                    required = false
            ) String cookieValue,
            Authentication authentication
    ) {

        UserAccount customer = null;

        boolean isAuthenticatedCustomer =
                authentication != null
                        && authentication.isAuthenticated()
                        && !(authentication instanceof AnonymousAuthenticationToken);

        if (isAuthenticatedCustomer) {

            UserAccount account = userAccountRepository
                    .findByEmailIgnoreCase(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.UNAUTHORIZED,
                            "Authenticated account not found."
                    ));

            if (account.getRole() != AccountRole.CUSTOMER) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Only customer accounts can place customer orders."
                );
            }

            customer = account;
        }

        // Guest checkout must prove ownership of its guest session.
        // Authenticated checkout also validates the session when a guest ID
        // is supplied, so that session can be considered for future syncing.
        String guestId = request.getGuestId();

        if (customer == null && (guestId == null || guestId.isBlank())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Guest session is required to place an order."
            );
        }

        if (guestId != null && !guestId.isBlank()) {
            guestSessionService.validateSession(guestId, cookieValue);
        }

        OrderResponse response = orderService.placeOrder(
                request,
                customer
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/{orderCode}")
    public ResponseEntity<OrderTrackingResponse> getOrderForTracking(
            @PathVariable String orderCode,
            @RequestParam String trackingToken
    ) {

        OrderTrackingResponse response =
                orderService.getOrderForTracking(
                        orderCode,
                        trackingToken
                );

        return ResponseEntity.ok(response);
    }

    /**
     * Paginated guest orders for the given guest session, newest first.
     * Used by the guest "My Orders" page so the guest can page through their
     * order history without loading every order at once.
     */
    @GetMapping("/guest")
    public ResponseEntity<OrderPageResponse> getGuestOrders(
            @RequestParam String guestId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "desc") String sort
    ) {
        OrderPageResponse response =
                orderService.getGuestOrdersPaginated(guestId, page, size, sort);
        return ResponseEntity.ok(response);
    }

    /**
     * Customer/guest generates a 6-digit pickup code for their READY order.
     * Ownership is verified inside the service: authenticated customers must
     * match the order's customer email; guests must supply a valid tracking
     * token.
     */
    @PostMapping("/{orderCode}/pickup-code")
    public ResponseEntity<PickupCodeResponse> generatePickupCode(
            @PathVariable String orderCode,
            @RequestParam(required = false) String trackingToken,
            Authentication authentication
    ) {

        String customerEmail = null;

        if (authentication != null
                && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)) {
            customerEmail = authentication.getName();
        }

        PickupCodeResponse response =
                orderService.generatePickupCode(
                        orderCode,
                        trackingToken,
                        customerEmail
                );

        return ResponseEntity.ok(response);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(
            IllegalArgumentException exception
    ) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", "The request couldn't be completed. Please check your information and try again."));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(
            MethodArgumentNotValidException exception
    ) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", "The information provided couldn't be processed. Please check your details and try again."));
    }
}