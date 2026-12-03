
package com.ciiccstore.foodstore.order;

import com.ciiccstore.foodstore.order.dto.OrderItemRequest;
import com.ciiccstore.foodstore.order.dto.OrderResponse;
import com.ciiccstore.foodstore.order.dto.OrderTrackingResponse;
import com.ciiccstore.foodstore.order.dto.PlaceOrderRequest;

import com.ciiccstore.foodstore.product.BundleItem;
import com.ciiccstore.foodstore.product.Product;
import com.ciiccstore.foodstore.product.ProductRepository;
import com.ciiccstore.foodstore.product.ProductType;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public OrderService(
            OrderRepository orderRepository,
            ProductRepository productRepository
    ) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public OrderResponse placeOrder(PlaceOrderRequest request) {

        validateOrderDetails(request);

        Order order = new Order();

        order.setOrderCode(generateOrderCode());
        order.setGuestId(request.getGuestId());
        order.setCustomerName(request.getCustomerName().trim());

        String contactNumber = request.getContactNumber();

        if (contactNumber == null || contactNumber.isBlank()) {
            order.setContactNumber(null);
        } else {
            order.setContactNumber(contactNumber.trim());
        }

        order.setOrderType(request.getOrderType());
        order.setPaymentMethod(request.getPaymentMethod());

        if (request.getOrderType() == OrderType.DINE_IN) {
            order.setTableNumber(request.getTableNumber().trim());
        } else {
            order.setTableNumber(null);
        }

        BigDecimal subtotal = BigDecimal.ZERO;

        for (OrderItemRequest itemRequest : request.getItems()) {

            if (itemRequest == null
                    || itemRequest.getProductId() == null
                    || itemRequest.getQuantity() == null
                    || itemRequest.getQuantity() < 1) {

                throw new IllegalArgumentException(
                        "Invalid product or quantity in order."
                );
            }

            Product product = productRepository
                    .findById(itemRequest.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Product not found: "
                                    + itemRequest.getProductId()
                    ));

            if (!Boolean.TRUE.equals(product.getAvailable())) {
                throw new IllegalArgumentException(
                        product.getName() + " is currently unavailable."
                );
            }

            int quantity = itemRequest.getQuantity();

            BigDecimal unitPrice = product.getPrice();

            BigDecimal lineTotal = unitPrice.multiply(
                    BigDecimal.valueOf(quantity)
            );

            OrderItem orderItem = new OrderItem();

            orderItem.setProduct(product);
            orderItem.setProductName(product.getName());
            orderItem.setImageUrl(product.getImageUrl());
            orderItem.setUnitPrice(unitPrice);
            orderItem.setQuantity(quantity);
            orderItem.setLineTotal(lineTotal);

            // Save bundle contents as a historical snapshot.
            if (product.getType() == ProductType.BUNDLE) {

                if (product.getBundleItems() == null
                        || product.getBundleItems().isEmpty()) {

                    throw new IllegalArgumentException(
                            "Bundle has no items: " + product.getName()
                    );
                }

                for (BundleItem bundleItem : product.getBundleItems()) {

                    Product componentProduct = bundleItem.getItem();

                    if (componentProduct == null) {
                        throw new IllegalArgumentException(
                                "Bundle contains an invalid product."
                        );
                    }

                    if (!Boolean.TRUE.equals(
                            componentProduct.getAvailable()
                    )) {
                        throw new IllegalArgumentException(
                                componentProduct.getName()
                                        + " inside "
                                        + product.getName()
                                        + " is unavailable."
                        );
                    }

                    OrderItemComponent component =
                            new OrderItemComponent();

                    component.setProductId(componentProduct.getId());
                    component.setProductName(componentProduct.getName());
                    component.setQuantityPerBundle(
                            bundleItem.getQuantity()
                    );

                    orderItem.addComponent(component);
                }
            }

            order.addItem(orderItem);

            subtotal = subtotal.add(lineTotal);
        }

        // No tax or delivery fee in the current demo.
        order.setSubtotal(subtotal);
        order.setTotal(subtotal);

        // Save the order and its related items.
        Order savedOrder = orderRepository.save(order);

        // Map the response before the transaction ends.
        return OrderResponse.from(savedOrder);
    }

    // Retrieve all orders belonging to a guest.
    @Transactional(readOnly = true)
    public List<OrderTrackingResponse> getGuestOrders(String guestId) {

        if (guestId == null || guestId.isBlank()) {
            throw new IllegalArgumentException(
                    "Guest ID is required."
            );
        }

        List<Order> orders =
                orderRepository.findAllByGuestIdOrderByCreatedAtDesc(
                        guestId.trim()
                );

        return orders.stream()
                .map(OrderTrackingResponse::from)
                .toList();
    }

    // Retrieve one order using its order code.
    @Transactional(readOnly = true)
    public OrderTrackingResponse getOrderForTracking(String orderCode) {

        if (orderCode == null || orderCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Please enter your order code."
            );
        }

        String normalizedOrderCode = orderCode.trim().toUpperCase();

        Order order = orderRepository
                .findByOrderCode(normalizedOrderCode)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No order was found with that order code."
                ));

        return OrderTrackingResponse.from(order);
    }

    private void validateOrderDetails(PlaceOrderRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Order request cannot be empty."
            );
        }

        if (request.getOrderType() == null) {
            throw new IllegalArgumentException(
                    "Please select an order type."
            );
        }

        if (request.getPaymentMethod() == null) {
            throw new IllegalArgumentException(
                    "Please select a payment method."
            );
        }

        if (request.getItems() == null
                || request.getItems().isEmpty()) {

            throw new IllegalArgumentException(
                    "Your cart is empty."
            );
        }

        if (request.getOrderType() == OrderType.DINE_IN) {

            if (request.getTableNumber() == null
                    || request.getTableNumber().isBlank()) {

                throw new IllegalArgumentException(
                        "Table number is required for dine-in."
                );
            }
        }
    }

    private String generateOrderCode() {

        String orderCode;

        do {
            orderCode = "FS-" + UUID.randomUUID()
                    .toString()
                    .replace("-", "")
                    .substring(0, 12)
                    .toUpperCase();

        } while (orderRepository.existsByOrderCode(orderCode));

        return orderCode;
    }
}
