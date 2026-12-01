package com.ciiccstore.foodstore.product.dto;

public record BundleItemResponse(
        Long id,
        ProductSummaryResponse item,
        int quantity
) {
}