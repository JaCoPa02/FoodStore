package com.ciiccstore.foodstore.order;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByOrderCode(String orderCode);

    Optional<Order> findByOrderCodeAndTrackingTokenHash(
            String orderCode,
            String trackingTokenHash
    );

    boolean existsByOrderCode(String orderCode);

    // NOTE: Only "items" is eagerly fetched here. "items.components" is NOT
    // included because Hibernate cannot simultaneously fetch multiple bag
    // collections (Order.items and OrderItem.components are both Lists).
    // Components are loaded lazily with @BatchSize on OrderItem.components
    // to avoid N+1 queries without triggering MultipleBagFetchException.
    @EntityGraph(attributePaths = {"items"})
    List<Order> findAllByCustomer_IdOrderByCreatedAtDesc(Long customerId);

    @EntityGraph(attributePaths = {"items"})
    List<Order> findAllByGuestIdAndCustomerIsNullOrderByCreatedAtDesc(
            String guestId
    );

    @EntityGraph(attributePaths = {"items"})
    List<Order> findAllByStatus(OrderStatus status);

    @EntityGraph(attributePaths = {"items"})
    List<Order> findAllByStatusOrderByCreatedAtAsc(OrderStatus status);

    @EntityGraph(attributePaths = {"items"})
    List<Order> findAllByCustomer_IdAndStatusIn(
            Long customerId,
            List<OrderStatus> statuses
    );

    // ========================================================================
    // PAGINATED ORDER LISTING METHODS
    // ========================================================================

    /**
     * Paginated customer orders, newest first (sort comes from Pageable).
     * Items are lazy-loaded inside the service transaction; {@code @EntityGraph}
     * is deliberately omitted here because Hibernate wraps paginated queries in a
     * subquery with column aliases that MariaDB 5.5 does not support.
     */
    Page<Order> findByCustomer_Id(Long customerId, Pageable pageable);

    /**
     * Paginated guest orders (orders with a guestId and no associated
     * customer), newest first (sort comes from Pageable).
     * Items are lazy-loaded inside the service transaction.
     */
    Page<Order> findByGuestIdAndCustomerIsNull(
            String guestId,
            Pageable pageable
    );

    /**
     * Paginated orders by status (sort comes from Pageable).
     * Items are lazy-loaded inside the service transaction.
     */
    Page<Order> findByStatus(OrderStatus status, Pageable pageable);

    /**
     * Paginated orders whose status is one of the given values, e.g. the
     * kitchen queue (CONFIRMED + PREPARING), oldest first (sort comes from
     * Pageable).
     * Items are lazy-loaded inside the service transaction.
     */
    Page<Order> findByStatusIn(
            List<OrderStatus> statuses,
            Pageable pageable
    );
}