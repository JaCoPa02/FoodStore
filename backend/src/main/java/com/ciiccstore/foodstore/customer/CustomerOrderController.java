package com.ciiccstore.foodstore.customer;

import com.ciiccstore.foodstore.order.OrderService;
import com.ciiccstore.foodstore.order.dto.OrderPageResponse;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/customer/orders")
public class CustomerOrderController {

    private final OrderService orderService;
    private final UserAccountRepository userAccountRepository;

    public CustomerOrderController(
            OrderService orderService,
            UserAccountRepository userAccountRepository
    ) {
        this.orderService = orderService;
        this.userAccountRepository = userAccountRepository;
    }

    @GetMapping
    public OrderPageResponse getCustomerOrders(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "desc") String sort
    ) {
        UserAccount account = userAccountRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new IllegalStateException(
                        "Authenticated account could not be found."
                ));

        return orderService.getCustomerOrdersPaginated(
                account.getId(),
                page,
                size,
                sort
        );
    }
}
