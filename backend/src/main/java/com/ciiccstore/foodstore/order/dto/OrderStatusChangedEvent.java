package com.ciiccstore.foodstore.order.dto;

import com.ciiccstore.foodstore.order.OrderStatus;

import java.time.LocalDateTime;

/**
 * Event published over WebSocket whenever an order's status changes.
 * Sent only to the order's owner (authenticated customer by email, or guest
 * by tracking token) and to staff/chef topics as appropriate.
 */
public class OrderStatusChangedEvent {

    private Long id;
    private String orderCode;
    private String orderStatus;
    private String customerName;
    private String customerEmail;
    private String guestId;
    private String preparedByChef;
    private LocalDateTime changedAt;

    public OrderStatusChangedEvent() {
    }

    public OrderStatusChangedEvent(
            Long id,
            String orderCode,
            OrderStatus orderStatus,
            String customerName,
            String customerEmail,
            String guestId,
            String preparedByChef
    ) {
        this.id = id;
        this.orderCode = orderCode;
        this.orderStatus = orderStatus != null ? orderStatus.name() : null;
        this.customerName = customerName;
        this.customerEmail = customerEmail;
        this.guestId = guestId;
        this.preparedByChef = preparedByChef;
        this.changedAt = LocalDateTime.now();
    }

    public OrderStatusChangedEvent(
            Long id,
            String orderCode,
            OrderStatus orderStatus,
            String customerName,
            String customerEmail,
            String guestId
    ) {
        this(id, orderCode, orderStatus, customerName, customerEmail, guestId, null);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public void setOrderCode(String orderCode) {
        this.orderCode = orderCode;
    }

    public String getOrderStatus() {
        return orderStatus;
    }

    public void setOrderStatus(String orderStatus) {
        this.orderStatus = orderStatus;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerEmail() {
        return customerEmail;
    }

    public void setCustomerEmail(String customerEmail) {
        this.customerEmail = customerEmail;
    }

    public String getGuestId() {
        return guestId;
    }

    public void setGuestId(String guestId) {
        this.guestId = guestId;
    }

    public String getPreparedByChef() {
        return preparedByChef;
    }

    public void setPreparedByChef(String preparedByChef) {
        this.preparedByChef = preparedByChef;
    }

    public LocalDateTime getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(LocalDateTime changedAt) {
        this.changedAt = changedAt;
    }
}
