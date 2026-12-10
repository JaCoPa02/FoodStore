package com.ciiccstore.foodstore.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Adds security-related response headers to every request.
 * <p>
 * Headers set:
 * <ul>
 *   <li>{@code X-Content-Type-Options: nosniff} — prevents MIME-type sniffing.</li>
 *   <li>{@code X-Frame-Options: DENY} — prevents clickjacking via iframes.</li>
 *   <li>{@code Referrer-Policy: strict-origin-when-cross-origin} — limits referrer
 *       information leaked to external sites.</li>
 *   <li>{@code Permissions-Policy} — disables powerful browser features not used
 *       by the application.</li>
 *   <li>{@code Strict-Transport-Security} — only when the request is HTTPS, tells
 *       browsers to always use HTTPS for this host.</li>
 * </ul>
 */
public class SecurityHeadersFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
        response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        response.setHeader(
                "Permissions-Policy",
                "geolocation=(), microphone=(), camera=(), " +
                "payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()"
        );

        if (request.isSecure()) {
            response.setHeader(
                    "Strict-Transport-Security",
                    "max-age=31536000; includeSubDomains"
            );
        }

        filterChain.doFilter(request, response);
    }
}
