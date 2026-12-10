package com.ciiccstore.foodstore.config;

import com.ciiccstore.foodstore.security.WebSocketAuthorizationInterceptor;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Configures STOMP over WebSocket (with SockJS fallback) for real-time order
 * status updates.
 *
 * Broker destinations:
 *   - /topic/orders/{orderCode}   public per-order topic (guests subscribe here)
 *   /user/topic/order-updates     user-scoped topic (authenticated customers)
 *   - /topic/staff/orders         new-order notifications for all staff
 *   - /topic/chef/orders          confirmation notifications for all chefs
 *
 * The /ws endpoint is permit-all so guests (no session) can connect. Ownership
 * is enforced client-side: guests only subscribe to orders whose order code they
 * know, and authenticated users only receive events addressed to their principal.
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                // Match the HTTP CORS allowed origin instead of allowing all origins.
                .setAllowedOriginPatterns("http://localhost:5173")
                .withSockJS();
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic", "/queue");
        registry.setUserDestinationPrefix("/user");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        // Authorize STOMP subscription destinations: staff/chef topics require
        // the matching role. Order topics remain open for guest order tracking.
        registration.interceptors(new WebSocketAuthorizationInterceptor());
    }
}
