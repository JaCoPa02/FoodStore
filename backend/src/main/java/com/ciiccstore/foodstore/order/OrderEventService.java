package com.ciiccstore.foodstore.order;

import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.order.dto.OrderStatusChangedEvent;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Publishes real-time order status change events over WebSocket.
 *
 * Delivery rules:
 *   - Authenticated customer: /user/topic/order-updates (routed to their
 *     sessions only, via Spring's user destination prefix).
 *   - Guest: /topic/orders/{orderCode} (per-order public topic; only the guest
 *     who knows the unguessable order code subscribes).
 *   - Staff / chef topics are published only when the status change is
 *     relevant to that role, reducing unnecessary broadcast traffic.
 */
@Service
public class OrderEventService {

    private final SimpMessagingTemplate messagingTemplate;

    public OrderEventService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * Notify the order's owner that the status has changed.
     */
    public void notifyOrderStatusChanged(com.ciiccstore.foodstore.order.Order order) {
        OrderStatusChangedEvent event = new OrderStatusChangedEvent(
                order.getId(),
                order.getOrderCode(),
                order.getStatus(),
                order.getCustomerName(),
                customerEmail(order),
                order.getGuestId(),
                order.getPreparedByChef()
        );

        UserAccount customer = order.getCustomer();

        if (customer != null && customer.getEmail() != null) {
            // Authenticated customer: deliver only to their own sessions.
            messagingTemplate.convertAndSendToUser(
                    customer.getEmail(),
                    "/topic/order-updates",
                    event
            );
        } else {
            // Guest: deliver to the per-order topic. Only the guest who knows
            // the order code subscribes here, so this is effectively owner-only.
            messagingTemplate.convertAndSend(
                    "/topic/orders/" + order.getOrderCode(),
                    event
            );
        }

        OrderStatus status = order.getStatus();

        // Staff: needs to know about confirmations, ready-for-pickup,
        // cancellations, and completions. PREPARING is chef-initiated and does
        // not require a staff rebroadcast.
        if (status == OrderStatus.CONFIRMED
                || status == OrderStatus.READY
                || status == OrderStatus.CANCELLED
                || status == OrderStatus.COMPLETED) {
            messagingTemplate.convertAndSend("/topic/staff/orders", event);
        }

        // Chef: needs to know about new confirmed orders, cancellations, and
        // completions. PREPARING and READY are chef-initiated, so the chef who
        // triggered the change already knows — no rebroadcast needed.
        if (status == OrderStatus.CONFIRMED
                || status == OrderStatus.CANCELLED
                || status == OrderStatus.COMPLETED) {
            messagingTemplate.convertAndSend("/topic/chef/orders", event);
        }
    }

    private String customerEmail(com.ciiccstore.foodstore.order.Order order) {
        UserAccount customer = order.getCustomer();
        return customer != null ? customer.getEmail() : null;
    }

    /**
     * Notify all staff that a new order has been created.
     */
    public void notifyNewOrder(com.ciiccstore.foodstore.order.Order order) {
        OrderStatusChangedEvent event = new OrderStatusChangedEvent(
                order.getId(),
                order.getOrderCode(),
                order.getStatus(),
                order.getCustomerName(),
                customerEmail(order),
                order.getGuestId()
        );
        messagingTemplate.convertAndSend("/topic/staff/orders", event);
    }

    /**
     * Notify all chefs that a staff member has confirmed an order.
     */
    public void notifyOrderConfirmed(com.ciiccstore.foodstore.order.Order order) {
        OrderStatusChangedEvent event = new OrderStatusChangedEvent(
                order.getId(),
                order.getOrderCode(),
                order.getStatus(),
                order.getCustomerName(),
                customerEmail(order),
                order.getGuestId()
        );
        messagingTemplate.convertAndSend("/topic/chef/orders", event);
    }
}
