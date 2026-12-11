package com.ciiccstore.foodstore.product.dto;

import com.ciiccstore.foodstore.product.ProductType;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public class UpdateProductRequest {

    @Size(max = 150)
    private String name;

    @Size(max = 1000)
    private String description;

    @DecimalMin(value = "0.00")
    private BigDecimal price;

    private ProductType type;

    private Long categoryId;

    private Boolean available;

    @Valid
    private List<@NotNull BundleItemRequest> bundleItems;

    public UpdateProductRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public ProductType getType() {
        return type;
    }

    public void setType(ProductType type) {
        this.type = type;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public Boolean getAvailable() {
        return available;
    }

    public void setAvailable(Boolean available) {
        this.available = available;
    }

    public List<BundleItemRequest> getBundleItems() {
        return bundleItems;
    }

    public void setBundleItems(List<BundleItemRequest> bundleItems) {
        this.bundleItems = bundleItems;
    }
}