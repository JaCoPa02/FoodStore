
package com.ciiccstore.foodstore.order;

import com.ciiccstore.foodstore.order.dto.OrderResponse;
import com.ciiccstore.foodstore.order.dto.OrderTrackingResponse;

import com.ciiccstore.foodstore.order.dto.PlaceOrderRequest;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @Valid @RequestBody PlaceOrderRequest request
    ) {

        OrderResponse response = orderService.placeOrder(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Retrieve all orders belonging to one guest.
    @GetMapping("/guest/{guestId}")
    public ResponseEntity<List<OrderTrackingResponse>> getGuestOrders(
            @PathVariable String guestId
    ) {

        List<OrderTrackingResponse> response =
                orderService.getGuestOrders(guestId);

        return ResponseEntity.ok(response);
    }

    // Track one order using its order code.
    @GetMapping("/{orderCode}")
    public ResponseEntity<OrderTrackingResponse> trackOrder(
            @PathVariable String orderCode
    ) {

        OrderTrackingResponse response =
                orderService.getOrderForTracking(orderCode);

        return ResponseEntity.ok(response);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadRequest(
            IllegalArgumentException exception
    ) {

        return ResponseEntity
                .badRequest()
                .body(Map.of("message", exception.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidationErrors(
            MethodArgumentNotValidException exception
    ) {

        String message = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(error ->
                        error.getField() + ": "
                                + error.getDefaultMessage()
                )
                .collect(Collectors.joining(", "));

        return ResponseEntity
                .badRequest()
                .body(Map.of("message", message));
    }
}
