package com.ciiccstore.foodstore.cart.controller;

import com.ciiccstore.foodstore.cart.dto.*;
import com.ciiccstore.foodstore.cart.service.CartService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
@CrossOrigin(origins = "http://localhost:5173")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping("/{guestSessionId}")
    public CartResponse getCart(
            @PathVariable String guestSessionId
    ) {
        return cartService.getCart(guestSessionId);
    }

    @PostMapping("/{guestSessionId}/items")
    public CartResponse addItem(
            @PathVariable String guestSessionId,
            @Valid @RequestBody AddCartItemRequest request
    ) {
        return cartService.addItem(
                guestSessionId,
                request
        );
    }

    @PatchMapping("/{guestSessionId}/items/{itemId}")
    public CartResponse updateItemQuantity(
            @PathVariable String guestSessionId,
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateCartItemRequest request
    ) {
        return cartService.updateItemQuantity(
                guestSessionId,
                itemId,
                request
        );
    }

    @DeleteMapping("/{guestSessionId}/items/{itemId}")
    public CartResponse removeItem(
            @PathVariable String guestSessionId,
            @PathVariable Long itemId
    ) {
        return cartService.removeItem(
                guestSessionId,
                itemId
        );
    }
}