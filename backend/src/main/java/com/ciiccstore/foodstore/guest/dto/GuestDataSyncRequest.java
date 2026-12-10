package com.ciiccstore.foodstore.guest.dto;

import jakarta.validation.constraints.NotBlank;

public record GuestDataSyncRequest(
        @NotBlank String guestSessionId,
        String cartChoice
) {
}