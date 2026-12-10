package com.ciiccstore.foodstore.order;

import com.ciiccstore.foodstore.customer.UserAccount;

import jakarta.persistence.Index;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.hibernate.annotations.BatchSize;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "orders",
        indexes = {
                @Index(name = "idx_orders_status", columnList = "status"),
                @Index(name = "idx_orders_created_at", columnList = "created_at"),
                @Index(name = "idx_orders_customer_id", columnList = "customer_id"),
        }
)
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false, unique = true, length = 30)
    private String orderCode;

    // Guest identifier from the frontend.
    @Column(length = 100)
    private String guestId;

    // SHA-256 hash of the guest tracking token.
    // The original token is never stored.
    @Column(length = 64)
    private String trackingTokenHash;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private UserAccount customer;

    @NotBlank
    @Column(nullable = false, length = 100)
    private String customerName;

    @Size(max = 20)
    @Pattern(
        regexp = "^09\\d{9}$",
        message = "Contact number must be a valid Philippines mobile number (11 digits, starting with 09, no letters)."
    )
    @Column(nullable = true, length = 20)
    private String contactNumber;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderType orderType;

    // Only required for DINE_IN.
    @Column(length = 20)
    private String tableNumber;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentMethod paymentMethod;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderStatus status = OrderStatus.PENDING;

    // The raw 6-digit pickup code for READY orders.
    // Kept alongside the hash so the same code can be re-issued before expiry.
    @Column(length = 6)
    private String pickupCode;

    // SHA-256 + Base64 hash of the 6-digit pickup code for READY orders.
    @Column(length = 64)
    private String pickupCodeHash;

    // The email of the chef who accepted this order for preparation.
    // Only this chef can advance the order to READY; other chefs are
    // blocked to avoid conflicts.
    @Column(length = 100)
    private String preparedByChef;

    // When the pickup code expires (15 minutes after generation).
    @Column(name = "pickup_code_expires_at")
    private LocalDateTime pickupCodeExpiresAt;

    // Whether the pickup code has been verified and the order completed.
    @Column(nullable = false)
    private boolean pickupCodeVerified = false;

    // Number of failed pickup-code verification attempts for the current code.
    @Column(nullable = false)
    private int pickupCodeAttempts = 0;

    @NotNull
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal;

    @NotNull
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal total;

    @OneToMany(
            mappedBy = "order",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @BatchSize(size = 20)
    private List<OrderItem> items = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Order() {
    }

    public void addItem(OrderItem item) {
        items.add(item);
        item.setOrder(this);
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();

        if (status == null) {
            status = OrderStatus.PENDING;
        }
    }

    public Long getId() {
        return id;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public void setOrderCode(String orderCode) {
        this.orderCode = orderCode;
    }

    public String getGuestId() {
        return guestId;
    }

    public void setGuestId(String guestId) {
        this.guestId = guestId;
    }

    public String getTrackingTokenHash() {
        return trackingTokenHash;
    }

    public void setTrackingTokenHash(String trackingTokenHash) {
        this.trackingTokenHash = trackingTokenHash;
    }

    public UserAccount getCustomer() {
        return customer;
    }

    public void setCustomer(UserAccount customer) {
        this.customer = customer;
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

    public List<OrderItem> getItems() {
        return items;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public String getPickupCodeHash() {
        return pickupCodeHash;
    }

    public void setPickupCodeHash(String pickupCodeHash) {
        this.pickupCodeHash = pickupCodeHash;
    }

    public String getPreparedByChef() {
        return preparedByChef;
    }

    public void setPreparedByChef(String preparedByChef) {
        this.preparedByChef = preparedByChef;
    }

    public String getPickupCode() {
        return pickupCode;
    }

    public void setPickupCode(String pickupCode) {
        this.pickupCode = pickupCode;
    }

    public LocalDateTime getPickupCodeExpiresAt() {
        return pickupCodeExpiresAt;
    }

    public void setPickupCodeExpiresAt(LocalDateTime pickupCodeExpiresAt) {
        this.pickupCodeExpiresAt = pickupCodeExpiresAt;
    }

    public boolean isPickupCodeVerified() {
        return pickupCodeVerified;
    }

    public void setPickupCodeVerified(boolean pickupCodeVerified) {
        this.pickupCodeVerified = pickupCodeVerified;
    }

    public int getPickupCodeAttempts() {
        return pickupCodeAttempts;
    }

    public void setPickupCodeAttempts(int pickupCodeAttempts) {
        this.pickupCodeAttempts = pickupCodeAttempts;
    }
}
