
package com.ciiccstore.foodstore.cart.service;

import com.ciiccstore.foodstore.cart.dto.*;
import com.ciiccstore.foodstore.cart.entity.Cart;
import com.ciiccstore.foodstore.cart.entity.CartItem;
import com.ciiccstore.foodstore.cart.repository.CartItemRepository;
import com.ciiccstore.foodstore.cart.repository.CartRepository;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.product.Product;
import com.ciiccstore.foodstore.product.ProductRepository;
import com.ciiccstore.foodstore.product.dto.BundleItemResponse;
import com.ciiccstore.foodstore.product.dto.ProductSummaryResponse;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

@Service
@Transactional
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;

    public CartService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository
    ) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
    }

    // =========================================
    // GUEST CART
    // =========================================

    @Transactional(readOnly = true)
    public CartResponse getCart(String guestSessionId) {

        Cart cart = cartRepository
                .findByGuestSessionId(guestSessionId)
                .orElse(null);

        if (cart == null) {
            return emptyCart(guestSessionId);
        }

        return toCartResponse(cart);
    }

    public CartResponse addItem(
            String guestSessionId,
            AddCartItemRequest request
    ) {
        Cart cart = cartRepository
                .findByGuestSessionId(guestSessionId)
                .orElseGet(() -> {
                    Cart newCart = new Cart();
                    newCart.setGuestSessionId(guestSessionId);
                    return cartRepository.save(newCart);
                });

        addProductToCart(cart, request);

        return toCartResponse(cart);
    }

    public CartResponse updateItemQuantity(
            String guestSessionId,
            Long itemId,
            UpdateCartItemRequest request
    ) {
        CartItem cartItem = findCartItem(itemId);

        if (!Objects.equals(
                cartItem.getCart().getGuestSessionId(),
                guestSessionId
        )) {
            throw new RuntimeException(
                    "This cart item does not belong to this guest."
            );
        }

        validateQuantity(request.quantity());

        cartItem.setQuantity(request.quantity());
        cartItemRepository.save(cartItem);

        return getCart(guestSessionId);
    }

    public CartResponse removeItem(
            String guestSessionId,
            Long itemId
    ) {
        CartItem cartItem = findCartItem(itemId);

        if (!Objects.equals(
                cartItem.getCart().getGuestSessionId(),
                guestSessionId
        )) {
            throw new RuntimeException(
                    "This cart item does not belong to this guest."
            );
        }

        cartItemRepository.delete(cartItem);

        return getCart(guestSessionId);
    }

    // =========================================
    // CUSTOMER CART
    // =========================================

    @Transactional(readOnly = true)
    public CartResponse getCustomerCart(UserAccount customer) {

        Cart cart = cartRepository
                .findByCustomer_Id(customer.getId())
                .orElse(null);

        if (cart == null) {
            return emptyCart(null);
        }

        return toCartResponse(cart);
    }

    public CartResponse addCustomerItem(
            UserAccount customer,
            AddCartItemRequest request
    ) {
        Cart cart = findOrCreateCustomerCart(customer);

        addProductToCart(cart, request);

        return toCartResponse(cart);
    }

    public CartResponse updateCustomerItemQuantity(
            UserAccount customer,
            Long itemId,
            UpdateCartItemRequest request
    ) {
        CartItem cartItem = findCartItem(itemId);

        Cart cart = cartItem.getCart();

        if (
                cart.getCustomer() == null ||
                        !Objects.equals(
                                cart.getCustomer().getId(),
                                customer.getId()
                        )
        ) {
            throw new RuntimeException(
                    "This cart item does not belong to this customer."
            );
        }

        validateQuantity(request.quantity());

        cartItem.setQuantity(request.quantity());
        cartItemRepository.save(cartItem);

        return getCustomerCart(customer);
    }

    public CartResponse removeCustomerItem(
            UserAccount customer,
            Long itemId
    ) {
        CartItem cartItem = findCartItem(itemId);

        Cart cart = cartItem.getCart();

        if (
                cart.getCustomer() == null ||
                        !Objects.equals(
                                cart.getCustomer().getId(),
                                customer.getId()
                        )
        ) {
            throw new RuntimeException(
                    "This cart item does not belong to this customer."
            );
        }

        cartItemRepository.delete(cartItem);

        return getCustomerCart(customer);
    }

    // =========================================
    // SHARED CART OPERATIONS
    // =========================================

    private Cart findOrCreateCustomerCart(UserAccount customer) {

        return cartRepository
                .findByCustomer_Id(customer.getId())
                .orElseGet(() -> {
                    Cart newCart = new Cart();
                    newCart.setCustomer(customer);
                    return cartRepository.save(newCart);
                });
    }

    private void addProductToCart(
            Cart cart,
            AddCartItemRequest request
    ) {
        validateQuantity(request.quantity());

        Product product = productRepository
                .findById(request.productId())
                .orElseThrow(() ->
                        new RuntimeException("Product not found.")
                );

        if (!Boolean.TRUE.equals(product.getAvailable())) {
            throw new RuntimeException(
                    "This product is currently unavailable."
            );
        }

        CartItem cartItem = cartItemRepository
                .findByCart_IdAndProduct_Id(
                        cart.getId(),
                        product.getId()
                )
                .orElseGet(() -> {
                    CartItem newItem = new CartItem();
                    newItem.setCart(cart);
                    newItem.setProduct(product);
                    newItem.setQuantity(0);
                    return newItem;
                });

        cartItem.setQuantity(
                cartItem.getQuantity() + request.quantity()
        );

        cartItemRepository.save(cartItem);

        boolean itemAlreadyInCart = cart.getItems()
                .stream()
                .anyMatch(item ->
                        item.getProduct().getId().equals(product.getId())
                );

        if (!itemAlreadyInCart) {
            cart.getItems().add(cartItem);
        }
    }

    private CartItem findCartItem(Long itemId) {
        return cartItemRepository
                .findById(itemId)
                .orElseThrow(() ->
                        new RuntimeException("Cart item not found.")
                );
    }

    private void validateQuantity(int quantity) {
        if (quantity <= 0) {
            throw new RuntimeException(
                    "Quantity must be greater than zero."
            );
        }
    }

    private CartResponse emptyCart(String guestSessionId) {
        return new CartResponse(
                guestSessionId,
                List.of(),
                0,
                BigDecimal.ZERO
        );
    }

    private CartResponse toCartResponse(Cart cart) {

        List<CartItemResponse> items = cart.getItems()
                .stream()
                .map(this::toCartItemResponse)
                .toList();

        int totalItems = items.stream()
                .mapToInt(CartItemResponse::quantity)
                .sum();

        BigDecimal subtotal = items.stream()
                .map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new CartResponse(
                cart.getGuestSessionId(),
                items,
                totalItems,
                subtotal
        );
    }

    private CartItemResponse toCartItemResponse(
            CartItem cartItem
    ) {
        Product product = cartItem.getProduct();

        BigDecimal lineTotal = product.getPrice()
                .multiply(
                        BigDecimal.valueOf(cartItem.getQuantity())
                );

        List<BundleItemResponse> bundleItems =
                product.getBundleItems()
                        .stream()
                        .map(bundleItem -> {
                            Product item = bundleItem.getItem();

                            ProductSummaryResponse itemResponse =
                                    new ProductSummaryResponse(
                                            item.getId(),
                                            item.getName(),
                                            item.getPrice(),
                                            item.getImageUrl()
                                    );

                            return new BundleItemResponse(
                                    bundleItem.getId(),
                                    itemResponse,
                                    bundleItem.getQuantity()
                            );
                        })
                        .toList();

        return new CartItemResponse(
                cartItem.getId(),
                product.getId(),
                product.getName(),
                product.getImageUrl(),
                product.getPrice(),
                product.getType(),
                Boolean.TRUE.equals(product.getAvailable()),
                cartItem.getQuantity(),
                lineTotal,
                bundleItems
        );
    }
}
