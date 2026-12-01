package com.ciiccstore.foodstore.product.dto;

import java.math.BigDecimal;

public record ProductSummaryResponse(
        Long id,
        String name,
        BigDecimal price,
        String imageUrl
) {
}