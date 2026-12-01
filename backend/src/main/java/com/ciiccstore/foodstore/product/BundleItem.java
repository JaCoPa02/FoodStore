package com.ciiccstore.foodstore.product;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;

@Entity
@Table(name = "bundle_items")
public class BundleItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The bundle that contains this item
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bundle_product_id", nullable = false)
    private Product bundle;

    // The actual product included in the bundle
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "item_product_id", nullable = false)
    private Product item;

    @Min(1)
    @Column(nullable = false)
    private int quantity;

    public BundleItem() {
    }

    public BundleItem(Product bundle, Product item, int quantity) {
        this.bundle = bundle;
        this.item = item;
        this.quantity = quantity;
    }

    public Long getId() {
        return id;
    }

    public Product getBundle() {
        return bundle;
    }

    public void setBundle(Product bundle) {
        this.bundle = bundle;
    }

    public Product getItem() {
        return item;
    }

    public void setItem(Product item) {
        this.item = item;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }
}