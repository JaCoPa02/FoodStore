
package com.ciiccstore.foodstore.cart.repository;

import com.ciiccstore.foodstore.cart.entity.Cart;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {

    @EntityGraph(attributePaths = {"items", "items.product"})
    Optional<Cart> findByGuestSessionId(String guestSessionId);

    @EntityGraph(attributePaths = {"items", "items.product"})
    Optional<Cart> findByCustomer_Id(Long customerId);
}
