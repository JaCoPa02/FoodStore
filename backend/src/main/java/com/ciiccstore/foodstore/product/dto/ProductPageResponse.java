package com.ciiccstore.foodstore.product.dto;

import java.util.List;

/**
 * Paginated page of product responses returned by {@code GET /api/products}.
 * Replaces the previous flat {@code List<ProductResponse>} contract so the
 * frontend can request only the page it needs, with filtering and sorting
 * applied on the server.
 */
public record ProductPageResponse(
        List<ProductResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean hasNext,
        boolean hasPrevious
) {
}
