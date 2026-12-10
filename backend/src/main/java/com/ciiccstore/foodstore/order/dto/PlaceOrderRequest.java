
package com.ciiccstore.foodstore.order.dto;

import com.ciiccstore.foodstore.order.OrderType;
import com.ciiccstore.foodstore.order.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.ArrayList;
import java.util.List;

public class PlaceOrderRequest {

    @NotBlank
    @Size(max = 100)
    private String customerName;

    @Size(max = 20)
    @Pattern(
        regexp = "^09\\d{9}$",
        message = "Contact number must be a valid Philippines mobile number (11 digits, starting with 09, no letters)."
    )
    private String contactNumber;

    @NotNull
    private OrderType orderType;

    @Size(max = 20)
    private String tableNumber;

    @NotNull
    private PaymentMethod paymentMethod;

    /**
     * When true, the e-wallet payment has been verified (demo PIN check passed)
     * and the order should be auto-confirmed (status CONFIRMED) instead of
     * waiting for staff confirmation. Ignored for CASH payments.
     */
    private boolean paymentVerified = false;

    @Size(max = 100)
    private String guestId;

    @NotEmpty
    @Valid
    private List<OrderItemRequest> items = new ArrayList<>();

    public PlaceOrderRequest() {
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

    public boolean isPaymentVerified() {
        return paymentVerified;
    }

    public void setPaymentVerified(boolean paymentVerified) {
        this.paymentVerified = paymentVerified;
    }

    public String getGuestId() {
        return guestId;
    }

    public void setGuestId(String guestId) {
        this.guestId = guestId;
    }

    public List<OrderItemRequest> getItems() {
        return items;
    }

    public void setItems(List<OrderItemRequest> items) {
        this.items = items;
    }
}
