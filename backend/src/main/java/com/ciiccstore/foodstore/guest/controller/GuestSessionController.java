package com.ciiccstore.foodstore.guest.controller;

import com.ciiccstore.foodstore.guest.dto.GuestSessionResponse;
import com.ciiccstore.foodstore.guest.service.GuestSessionService;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/guest-session")
public class GuestSessionController {

    private final GuestSessionService guestSessionService;

    public GuestSessionController(
            GuestSessionService guestSessionService
    ) {
        this.guestSessionService = guestSessionService;
    }

    @GetMapping("/current")
    public ResponseEntity<GuestSessionResponse> getCurrentSession(
            @CookieValue(
                    name = GuestSessionService.COOKIE_NAME,
                    required = false
            ) String cookieValue,
            HttpServletResponse response
    ) {

        GuestSessionService.SessionResult session =
                guestSessionService.getOrCreateSession(cookieValue);

        ResponseCookie cookie = ResponseCookie
                .from(
                        GuestSessionService.COOKIE_NAME,
                        session.cookieValue()
                )
                .httpOnly(true)
                .secure(guestSessionService.isCookieSecure())
                .sameSite("Lax")
                .path("/api")
                .maxAge(Duration.ofDays(365))
                .build();

        response.setHeader(
                HttpHeaders.SET_COOKIE,
                cookie.toString()
        );

        return ResponseEntity.ok(
                new GuestSessionResponse(session.guestSessionId())
        );
    }
}