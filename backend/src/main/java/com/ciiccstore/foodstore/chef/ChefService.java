package com.ciiccstore.foodstore.chef;

import com.ciiccstore.foodstore.order.Order;
import com.ciiccstore.foodstore.order.OrderRepository;
import com.ciiccstore.foodstore.order.OrderService;
import com.ciiccstore.foodstore.order.OrderStatus;
import com.ciiccstore.foodstore.order.dto.OrderPageResponse;
import com.ciiccstore.foodstore.order.dto.OrderResponse;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ChefService {

    private final OrderRepository orderRepository;
    private final OrderService orderService;

    public ChefService(OrderRepository orderRepository, OrderService orderService) {
        this.orderRepository = orderRepository;
        this.orderService = orderService;
    }

    @Transactional(readOnly = true)
    public OrderPageResponse getKitchenQueue(int page, int size, String sort) {
        return orderService.getKitchenQueuePaginated(page, size, sort);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found."
                ));
        return OrderResponse.from(order, null);
    }

    @Transactional
    public OrderResponse startPreparation(Long orderId, String chefEmail) {
        if (chefEmail == null || chefEmail.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Chef email is required."
            );
        }
        return orderService.startPreparation(orderId, chefEmail);
    }

    @Transactional
    public OrderResponse markReady(Long orderId, String chefEmail) {
        if (chefEmail == null || chefEmail.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Chef email is required."
            );
        }
        return orderService.markReady(orderId, chefEmail);
    }
}
