package com.ciiccstore.foodstore.staff.dto;

import com.ciiccstore.foodstore.order.Order;
import com.ciiccstore.foodstore.order.OrderStatus;
import com.ciiccstore.foodstore.order.dto.OrderResponse;
import com.ciiccstore.foodstore.order.OrderType;
import com.ciiccstore.foodstore.order.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Staff-facing order summary: a subset of {@link OrderResponse} fields that
 * deliberately excludes the guest tracking token.
 */
public class StaffOrderResponse {

    private Long id;
    private String orderCode;
    private String customerName;
    private String contactNumber;
    private OrderType orderType;
    private String tableNumber;
    private PaymentMethod paymentMethod;
    private OrderStatus status;
    private BigDecimal subtotal;
    private BigDecimal total;
    private LocalDateTime createdAt;
    private List<OrderResponse.OrderItemResponse> items;
    private String pickupCode;

    public StaffOrderResponse() {
    }

    public static StaffOrderResponse from(Order order) {

        StaffOrderResponse response = new StaffOrderResponse();

        response.id = order.getId();
        response.orderCode = order.getOrderCode();
        response.customerName = order.getCustomerName();
        response.contactNumber = order.getContactNumber();
        response.orderType = order.getOrderType();
        response.tableNumber = order.getTableNumber();
        response.paymentMethod = order.getPaymentMethod();
        response.status = order.getStatus();
        response.subtotal = order.getSubtotal();
        response.total = order.getTotal();
        response.createdAt = order.getCreatedAt();
        response.pickupCode = order.getPickupCode();

        response.items = order.getItems()
                .stream()
                .map(OrderResponse.OrderItemResponse::from)
                .toList();

        return response;
    }

    public static StaffOrderResponse from(Order order, String pickupCode) {

        StaffOrderResponse response = from(order);
        response.pickupCode = pickupCode;
        return response;
    }

    public static StaffOrderResponse from(OrderResponse response) {

        StaffOrderResponse staffResponse = new StaffOrderResponse();

        staffResponse.id = response.getId();
        staffResponse.orderCode = response.getOrderCode();
        staffResponse.customerName = response.getCustomerName();
        staffResponse.contactNumber = response.getContactNumber();
        staffResponse.orderType = response.getOrderType();
        staffResponse.tableNumber = response.getTableNumber();
        staffResponse.paymentMethod = response.getPaymentMethod();
        staffResponse.status = response.getStatus();
        staffResponse.subtotal = response.getSubtotal();
        staffResponse.total = response.getTotal();
        staffResponse.createdAt = response.getCreatedAt();
        staffResponse.items = response.getItems();

        return staffResponse;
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

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getContactNumber() {
        return contactNumber;
    }

    public void setContactNumber(String contactNumber) {
        this.contactNumber = contactNumber;
    }

    public OrderType getOrderType() {
        return orderType;
    }

    public void setOrderType(OrderType orderType) {
        this.orderType = orderType;
    }

    public String getTableNumber() {
        return tableNumber;
    }

    public void setTableNumber(String tableNumber) {
        this.tableNumber = tableNumber;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(BigDecimal subtotal) {
        this.subtotal = subtotal;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public List<OrderResponse.OrderItemResponse> getItems() {
        return items;
    }

    public void setItems(List<OrderResponse.OrderItemResponse> items) {
        this.items = items;
    }

    public String getPickupCode() {
        return pickupCode;
    }

    public void setPickupCode(String pickupCode) {
        this.pickupCode = pickupCode;
    }
}
