package com.ciiccstore.foodstore.product.dto;

import com.ciiccstore.foodstore.product.ProductType;

import java.math.BigDecimal;
import java.util.List;

public record ProductResponse(
        Long id,
        String name,
        String description,
        BigDecimal price,
        String imageUrl,
        ProductType type,
        BigDecimal rating,
        boolean available,
        CategoryResponse category,
        List<BundleItemResponse> bundleItems
) {
}