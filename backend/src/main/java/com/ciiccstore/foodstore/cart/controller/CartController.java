package com.ciiccstore.foodstore.cart.controller;

import com.ciiccstore.foodstore.cart.dto.AddCartItemRequest;
import com.ciiccstore.foodstore.cart.dto.CartResponse;
import com.ciiccstore.foodstore.cart.dto.UpdateCartItemRequest;
import com.ciiccstore.foodstore.cart.service.CartService;
import com.ciiccstore.foodstore.guest.service.GuestSessionService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;
    private final GuestSessionService guestSessionService;

    public CartController(
            CartService cartService,
            GuestSessionService guestSessionService
    ) {
        this.cartService = cartService;
        this.guestSessionService = guestSessionService;
    }

    @GetMapping("/{guestSessionId}")
    public CartResponse getCart(
            @PathVariable String guestSessionId,
            @CookieValue(
                    name = GuestSessionService.COOKIE_NAME,
                    required = false
            ) String cookieValue
    ) {
        guestSessionService.validateSession(guestSessionId, cookieValue);

        return cartService.getCart(guestSessionId);
    }

    @PostMapping("/{guestSessionId}/items")
    public CartResponse addItem(
            @PathVariable String guestSessionId,
            @CookieValue(
                    name = GuestSessionService.COOKIE_NAME,
                    required = false
            ) String cookieValue,
            @Valid @RequestBody AddCartItemRequest request
    ) {
        guestSessionService.validateSession(guestSessionId, cookieValue);

        return cartService.addItem(guestSessionId, request);
    }

    @PatchMapping("/{guestSessionId}/items/{cartItemId}")
    public CartResponse updateItem(
            @PathVariable String guestSessionId,
            @PathVariable Long cartItemId,
            @CookieValue(
                    name = GuestSessionService.COOKIE_NAME,
                    required = false
            ) String cookieValue,
            @Valid @RequestBody UpdateCartItemRequest request
    ) {
        guestSessionService.validateSession(guestSessionId, cookieValue);

        return cartService.updateItemQuantity(
                guestSessionId,
                cartItemId,
                request
        );
    }

    @DeleteMapping("/{guestSessionId}/items/{cartItemId}")
    public CartResponse removeItem(
            @PathVariable String guestSessionId,
            @PathVariable Long cartItemId,
            @CookieValue(
                    name = GuestSessionService.COOKIE_NAME,
                    required = false
            ) String cookieValue
    ) {
        guestSessionService.validateSession(guestSessionId, cookieValue);

        return cartService.removeItem(
                guestSessionId,
                cartItemId
        );
    }
}