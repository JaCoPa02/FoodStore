package com.ciiccstore.foodstore.guest.dto;

public record GuestDataSyncResponse(
        boolean alreadySynchronized,
        boolean cartSynced,
        int ordersSynced,
        String message
) {
}