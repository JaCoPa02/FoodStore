package com.ciiccstore.foodstore.chef;

import com.ciiccstore.foodstore.order.OrderService;
import com.ciiccstore.foodstore.order.OrderStatus;
import com.ciiccstore.foodstore.order.dto.OrderPageResponse;
import com.ciiccstore.foodstore.order.dto.OrderResponse;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController
@RequestMapping("/api/chef")
@PreAuthorize("hasAnyRole('CHEF', 'ADMIN')")
public class ChefController {

    private final ChefService chefService;

    public ChefController(ChefService chefService) {
        this.chefService = chefService;
    }

    /**
     * Kitchen queue: CONFIRMED and PREPARING orders, oldest first. Paginated.
     */
    @GetMapping("/queue")
    public OrderPageResponse getKitchenQueue(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "asc") String sort
    ) {
        return chefService.getKitchenQueue(page, size, sort);
    }

    /**
     * Get a single order's details for preparation.
     */
    @GetMapping("/orders/{orderId}")
    public OrderResponse getOrder(@PathVariable Long orderId) {
        return chefService.getOrder(orderId);
    }

    /**
     * Start preparation on a CONFIRMED order (CONFIRMED → PREPARING).
     */
    @PostMapping("/orders/{orderId}/start-preparation")
    public OrderResponse startPreparation(
            @PathVariable Long orderId,
            @RequestParam String chefEmail
    ) {
        return chefService.startPreparation(orderId, chefEmail);
    }

    /**
     * Mark preparation complete on a PREPARING order (PREPARING → READY).
     * Generates a pickup code for the customer.
     */
    @PostMapping("/orders/{orderId}/mark-ready")
    public OrderResponse markReady(
            @PathVariable Long orderId,
            @RequestParam String chefEmail
    ) {
        return chefService.markReady(orderId, chefEmail);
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
