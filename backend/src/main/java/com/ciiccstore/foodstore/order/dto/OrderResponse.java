
package com.ciiccstore.foodstore.order.dto;

import com.ciiccstore.foodstore.order.Order;
import com.ciiccstore.foodstore.order.OrderItem;
import com.ciiccstore.foodstore.order.OrderItemComponent;
import com.ciiccstore.foodstore.order.OrderStatus;
import com.ciiccstore.foodstore.order.OrderType;
import com.ciiccstore.foodstore.order.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class OrderResponse {

    private Long id;
    private String orderCode;
    private String trackingToken;
    private String customerName;
    private String contactNumber;
    private OrderType orderType;
    private String tableNumber;
    private PaymentMethod paymentMethod;
    private OrderStatus status;
    private String preparedByChef;
    private BigDecimal subtotal;
    private BigDecimal total;
    private LocalDateTime createdAt;
    private List<OrderItemResponse> items;

    public OrderResponse() {
    }

    public static OrderResponse from(Order order) {
        return from(order, null);
    }

    public static OrderResponse from(
            Order order,
            String trackingToken
    ) {

        OrderResponse response = new OrderResponse();

        response.id = order.getId();
        response.orderCode = order.getOrderCode();
        response.trackingToken = trackingToken;
        response.customerName = order.getCustomerName();
        response.contactNumber = order.getContactNumber();
        response.orderType = order.getOrderType();
        response.tableNumber = order.getTableNumber();
        response.paymentMethod = order.getPaymentMethod();
        response.status = order.getStatus();
        response.preparedByChef = order.getPreparedByChef();
        response.subtotal = order.getSubtotal();
        response.total = order.getTotal();
        response.createdAt = order.getCreatedAt();

        response.items = order.getItems()
                .stream()
                .map(OrderItemResponse::from)
                .toList();

        return response;
    }

    public Long getId() {
        return id;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public String getTrackingToken() {
        return trackingToken;
    }

    public String getCustomerName() {
        return customerName;
    }

    public String getContactNumber() {
        return contactNumber;
    }

    public OrderType getOrderType() {
        return orderType;
    }

    public String getTableNumber() {
        return tableNumber;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public String getPreparedByChef() {
        return preparedByChef;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public List<OrderItemResponse> getItems() {
        return items;
    }

    public static class OrderItemResponse {

        private Long productId;
        private String productName;
        private String imageUrl;
        private BigDecimal unitPrice;
        private int quantity;
        private BigDecimal lineTotal;
        private List<ComponentResponse> components;

        public OrderItemResponse() {
        }

        public static OrderItemResponse from(OrderItem item) {

            OrderItemResponse response = new OrderItemResponse();

            response.productId = item.getProduct() == null
                    ? null
                    : item.getProduct().getId();

            response.productName = item.getProductName();
            response.imageUrl = item.getImageUrl();
            response.unitPrice = item.getUnitPrice();
            response.quantity = item.getQuantity();
            response.lineTotal = item.getLineTotal();

            response.components = item.getComponents()
                    .stream()
                    .map(ComponentResponse::from)
                    .toList();

            return response;
        }

        public Long getProductId() {
            return productId;
        }

        public String getProductName() {
            return productName;
        }

        public String getImageUrl() {
            return imageUrl;
        }

        public BigDecimal getUnitPrice() {
            return unitPrice;
        }

        public int getQuantity() {
            return quantity;
        }

        public BigDecimal getLineTotal() {
            return lineTotal;
        }

        public List<ComponentResponse> getComponents() {
            return components;
        }
    }

    public static class ComponentResponse {

        private Long productId;
        private String productName;
        private int quantityPerBundle;

        public ComponentResponse() {
        }

        public static ComponentResponse from(
                OrderItemComponent component
        ) {

            ComponentResponse response = new ComponentResponse();

            response.productId = component.getProductId();
            response.productName = component.getProductName();
            response.quantityPerBundle =
                    component.getQuantityPerBundle();

            return response;
        }

        public Long getProductId() {
            return productId;
        }

        public String getProductName() {
            return productName;
        }

        public int getQuantityPerBundle() {
            return quantityPerBundle;
        }
    }
}
