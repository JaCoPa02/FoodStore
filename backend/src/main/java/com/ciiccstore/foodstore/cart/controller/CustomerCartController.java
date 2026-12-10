
package com.ciiccstore.foodstore.cart.controller;

import com.ciiccstore.foodstore.cart.dto.AddCartItemRequest;
import com.ciiccstore.foodstore.cart.dto.CartResponse;
import com.ciiccstore.foodstore.cart.dto.UpdateCartItemRequest;
import com.ciiccstore.foodstore.cart.service.CartService;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customer/cart")
public class CustomerCartController {

    private final CartService cartService;
    private final UserAccountRepository userAccountRepository;

    public CustomerCartController(
            CartService cartService,
            UserAccountRepository userAccountRepository
    ) {
        this.cartService = cartService;
        this.userAccountRepository = userAccountRepository;
    }

    @GetMapping
    public CartResponse getCart(Authentication authentication) {
        UserAccount customer = getAuthenticatedCustomer(authentication);

        return cartService.getCustomerCart(customer);
    }

    @PostMapping("/items")
    public CartResponse addItem(
            Authentication authentication,
            @Valid @RequestBody AddCartItemRequest request
    ) {
        UserAccount customer = getAuthenticatedCustomer(authentication);

        return cartService.addCustomerItem(customer, request);
    }

    @PatchMapping("/items/{cartItemId}")
    public CartResponse updateItem(
            Authentication authentication,
            @PathVariable Long cartItemId,
            @Valid @RequestBody UpdateCartItemRequest request
    ) {
        UserAccount customer = getAuthenticatedCustomer(authentication);

        return cartService.updateCustomerItemQuantity(
                customer,
                cartItemId,
                request
        );
    }

    @DeleteMapping("/items/{cartItemId}")
    public CartResponse removeItem(
            Authentication authentication,
            @PathVariable Long cartItemId
    ) {
        UserAccount customer = getAuthenticatedCustomer(authentication);

        return cartService.removeCustomerItem(
                customer,
                cartItemId
        );
    }

    private UserAccount getAuthenticatedCustomer(
            Authentication authentication
    ) {
        return userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated customer could not be found."
                        )
                );
    }
}
