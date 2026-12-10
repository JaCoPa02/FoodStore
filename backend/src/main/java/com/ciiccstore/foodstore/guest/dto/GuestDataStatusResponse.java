package com.ciiccstore.foodstore.guest.dto;

public record GuestDataStatusResponse(
        boolean hasData,
        boolean hasCart,
        int ordersCount,
        boolean alreadySynchronized,
        String message,
        boolean customerHasCart,
        boolean cartConflict,
        boolean syncCodeRequired
) {
}