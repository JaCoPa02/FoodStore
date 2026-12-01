package com.ciiccstore.foodstore.cart.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(

        String guestSessionId,
        List<CartItemResponse> items,
        int totalItems,
        BigDecimal subtotal

) {
}