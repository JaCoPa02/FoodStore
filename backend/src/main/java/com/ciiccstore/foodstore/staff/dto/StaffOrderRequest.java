package com.ciiccstore.foodstore.staff.dto;

import com.ciiccstore.foodstore.order.OrderType;
import com.ciiccstore.foodstore.order.PaymentMethod;
import com.ciiccstore.foodstore.order.dto.OrderItemRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.ArrayList;
import java.util.List;

/**
 * Request for a staff member to create a counter order on behalf of a
 * walk-in customer. The order is auto-confirmed (status {@code CONFIRMED})
 * and goes directly to the kitchen queue.
 */
public class StaffOrderRequest {

    @NotBlank
    @Size(max = 100)
    private String customerName;

    @Size(max = 20)
    private String contactNumber;

    @NotNull
    private OrderType orderType;

    @Size(max = 20)
    private String tableNumber;

    @NotNull
    private PaymentMethod paymentMethod;

    @NotEmpty
    @Valid
    private List<OrderItemRequest> items = new ArrayList<>();

    public StaffOrderRequest() {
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

    public List<OrderItemRequest> getItems() {
        return items;
    }

    public void setItems(List<OrderItemRequest> items) {
        this.items = items;
    }
}
