package com.ciiccstore.foodstore.admin.dto;

import java.time.LocalDateTime;

public record AdminAccountResponse(
        Long id,
        String fullName,
        String email,
        String role,
        boolean enabled,
        String createdAt
) {
}
