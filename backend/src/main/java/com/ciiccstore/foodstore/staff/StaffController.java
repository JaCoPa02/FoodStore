package com.ciiccstore.foodstore.staff;

import com.ciiccstore.foodstore.order.dto.OrderPageResponse;
import com.ciiccstore.foodstore.staff.dto.StaffOrderRequest;
import com.ciiccstore.foodstore.staff.dto.StaffOrderResponse;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;

@RestController
@RequestMapping("/api/staff")
@PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    /**
     * List all orders for staff oversight (PENDING, CONFIRMED, PREPARING,
     * READY, COMPLETED, CANCELLED). Tracking tokens are excluded.
     * Results are paginated, newest first.
     */
    @GetMapping("/orders")
    public ResponseEntity<OrderPageResponse> listOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "desc") String sort
    ) {
        return ResponseEntity.ok(staffService.listAllOrders(page, size, sort));
    }

    /**
     * Get a single order's details.
     */
    @GetMapping("/orders/{orderId}")
    public ResponseEntity<StaffOrderResponse> getOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(staffService.getOrder(orderId));
    }

    /**
     * Create a new counter order on behalf of a walk-in customer.
     * Body: StaffOrderRequest (customer name, items, order type, payment, etc.)
     * The order is auto-confirmed and goes directly to the kitchen queue.
     */
    @PostMapping("/orders/create")
    public ResponseEntity<StaffOrderResponse> createOrder(
            @RequestBody @Valid StaffOrderRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(staffService.createOrder(request));
    }

    /**
     * Confirm a PENDING order (PENDING -> CONFIRMED). The confirming staff
     * member is resolved from the security context.
     */
    @PostMapping("/orders/{orderId}/confirm")
    public ResponseEntity<StaffOrderResponse> confirmOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(staffService.confirmOrder(orderId));
    }

    /**
     * Cancel a PENDING or CONFIRMED order.
     * Body: { "reason": "..." }
     */
    @PostMapping("/orders/{orderId}/cancel")
    public ResponseEntity<StaffOrderResponse> cancelOrder(
            @PathVariable Long orderId,
            @RequestBody Map<String, String> body
    ) {

        String reason = body == null ? null : body.get("reason");
        if (reason == null || reason.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Cancellation reason is required."
            );
        }
        return ResponseEntity.ok(staffService.cancelOrder(orderId, reason));
    }

    /**
     * Mark pickup as complete for a READY order after the customer presents
     * the 6-digit pickup code to staff. Staff submits the presented code and
     * the backend verifies it before setting COMPLETED.
     */
    @PostMapping("/orders/{orderId}/pickup-complete")
    public ResponseEntity<StaffOrderResponse> pickupComplete(
            @PathVariable Long orderId,
            @RequestParam String pickupCode
    ) {
        return ResponseEntity.ok(staffService.completePickup(orderId, pickupCode));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(
            IllegalArgumentException exception
    ) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", "The request couldn't be completed. Please check your information and try again."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleResponseStatus(
            ResponseStatusException exception
    ) {
        return ResponseEntity
                .status(exception.getStatusCode())
                .body(Map.of("message", politeMessage(exception.getStatusCode())));
    }

    private String politeMessage(HttpStatusCode status) {
        switch (status.value()) {
            case 400:
                return "The request couldn't be completed. Please check your information and try again.";
            case 401:
                return "You need to be signed in to do this. Please sign in and try again.";
            case 403:
                return "You're not allowed to do this. Please contact support if you believe this is a mistake.";
            case 404:
                return "We couldn't find what you're looking for. It may have been removed.";
            case 409:
                return "This action conflicts with the current state of your order. Please refresh and try again.";
            case 422:
                return "The information provided couldn't be processed. Please check your details and try again.";
            case 500:
            case 502:
            case 503:
            case 504:
                return "Our servers are having trouble. Please try again in a moment.";
            default:
                return "Something went wrong. Please try again.";
        }
    }
}
