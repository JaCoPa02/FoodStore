package com.ciiccstore.foodstore.order.dto;

import java.util.List;

/**
 * Paginated page of order responses returned by the staff, chef, and customer
 * order listing endpoints. Mirrors {@link
 * com.ciiccstore.foodstore.product.dto.ProductPageResponse} so the frontend
 * can request only the page it needs, with sorting applied on the server.
 */
public record OrderPageResponse(
        List<OrderResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean hasNext,
        boolean hasPrevious
) {
}
