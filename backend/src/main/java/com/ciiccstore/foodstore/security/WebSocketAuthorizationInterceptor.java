package com.ciiccstore.foodstore.security;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Arrays;
import java.util.Set;

/**
 * Authorizes STOMP subscription destinations over WebSocket.
 * <p>
 * Guests may subscribe to order topics ({@code /topic/orders/**}) so they can
 * track their own orders. Staff and chef topics require the matching role.
 * The {@code /user/} prefix is handled automatically by Spring (only
 * authenticated users receive user-scoped messages).
 * <p>
 * Denied subscriptions are silently dropped (returning {@code null}) rather
 * than throwing, so a single failed authorization cannot take down the
 * entire client-inbound channel.
 */
public class WebSocketAuthorizationInterceptor implements ChannelInterceptor {

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        try {
            StompHeaderAccessor accessor =
                    MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
            if (accessor == null || accessor.getCommand() != StompCommand.SUBSCRIBE) {
                return message;
            }

            String destination = accessor.getDestination();
            if (destination == null) {
                return message;
            }

            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            boolean authenticated =
                    auth != null && auth.isAuthenticated()
                            && !(auth instanceof AnonymousAuthenticationToken);

            if (destination.startsWith("/topic/staff/")) {
                if (!authenticated || !hasAnyRole(auth, "STAFF", "ADMIN")) {
                    return null;
                }
            } else if (destination.startsWith("/topic/chef/")) {
                if (!authenticated || !hasAnyRole(auth, "CHEF", "ADMIN")) {
                    return null;
                }
            }

            return message;
        } catch (Exception ex) {
            // Never let an authorization failure crash the client-inbound channel.
            return null;
        }
    }

    private boolean hasAnyRole(Authentication auth, String... roles) {
        if (auth == null) {
            return false;
        }
        Set<String> authorities = AuthorityUtils.authorityListToSet(auth.getAuthorities());
        return Arrays.stream(roles)
                .map(role -> "ROLE_" + role)
                .anyMatch(authorities::contains);
    }
}
