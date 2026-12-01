
package com.ciiccstore.foodstore.cart.dto;

import com.ciiccstore.foodstore.product.ProductType;
import com.ciiccstore.foodstore.product.dto.BundleItemResponse;

import java.math.BigDecimal;
import java.util.List;

public record CartItemResponse(

        Long id,
        Long productId,
        String name,
        String imageUrl,
        BigDecimal price,
        ProductType type,
        boolean available,
        int quantity,
        BigDecimal lineTotal,
        List<BundleItemResponse> bundleItems

) {
}
