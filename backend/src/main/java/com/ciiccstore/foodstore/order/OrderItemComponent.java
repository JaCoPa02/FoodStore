package com.ciiccstore.foodstore.order;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

@Entity
@Table(name = "order_item_components")
public class OrderItemComponent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_item_id", nullable = false)
    private OrderItem orderItem;

    // Original product ID, saved as a value rather than a relationship
    private Long productId;

    @NotBlank
    @Column(nullable = false, length = 150)
    private String productName;

    // Quantity of this component inside one bundle
    @Min(1)
    @Column(nullable = false)
    private int quantityPerBundle;

    public OrderItemComponent() {
    }

    public Long getId() {
        return id;
    }

    public OrderItem getOrderItem() {
        return orderItem;
    }

    public void setOrderItem(OrderItem orderItem) {
        this.orderItem = orderItem;
    }

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public int getQuantityPerBundle() {
        return quantityPerBundle;
    }

    public void setQuantityPerBundle(int quantityPerBundle) {
        this.quantityPerBundle = quantityPerBundle;
    }
}