package com.ciiccstore.foodstore.security;

import com.ciiccstore.foodstore.product.ProductNotFoundException;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.Map;

/**
 * Global exception handling for the REST API.
 * <p>
 * Maps domain and validation exceptions to generic HTTP error responses so no
 * implementation details leak to the client. All messages are intentionally
 * generic to avoid information disclosure.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    /**
     * A requested resource (e.g. a product) was not found.
     */
    @ExceptionHandler(ProductNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleProductNotFound(
            ProductNotFoundException exception
    ) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "The requested resource was not found."));
    }

    /**
     * Request body or parameter validation failed. Returns the offending
     * fields so the client can correct the request.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(
            MethodArgumentNotValidException exception
    ) {
        Map<String, String> fieldErrors = new HashMap<>();
        for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {
            fieldErrors.put(
                    fieldError.getField(),
                    fieldError.getDefaultMessage() != null
                            ? fieldError.getDefaultMessage()
                            : "Invalid value."
            );
        }

        Map<String, Object> body = new HashMap<>();
        body.put("message", "Validation failed.");
        body.put("errors", fieldErrors);

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    /**
     * Method-level authorization denials (for example {@code @PreAuthorize} on
     * controller methods) are raised inside the Spring AOP chain, after the
     * filter chain has finished, so they are not seen by the filter chain's
     * access denied handler. Map them to 403 to match that behaviour instead
     * of letting the catch-all handler turn them into a 500.
     */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> handleAccessDenied(
            AccessDeniedException exception
    ) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("message", "Forbidden."));
    }

    /**
     * Maps a {@link ResponseStatusException} to its declared HTTP status code
     * so that service-layer validation errors (e.g. 409 conflict, 403 forbidden)
     * are returned with the correct status instead of a generic 500.
     */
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

    /**
     * Catch-all for unexpected errors. Returns a generic 500 without exposing
     * stack traces or internal details.
     */
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntime(
            RuntimeException exception
    ) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "An unexpected error occurred."));
    }}
