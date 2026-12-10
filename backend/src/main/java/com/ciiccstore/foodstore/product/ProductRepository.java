
package com.ciiccstore.foodstore.product;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query(
        value = """
            SELECT p
            FROM Product p
            JOIN FETCH p.category
            WHERE p.available = true
              AND (:categoryId IS NULL OR p.category.id = :categoryId)
              AND (
                    :search IS NULL
                    OR :search = ''
                    OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
              )
              AND (:minPrice IS NULL OR p.price >= :minPrice)
              AND (:maxPrice IS NULL OR p.price <= :maxPrice)
              AND (:minRating IS NULL OR p.rating >= :minRating)
            """,
        countQuery = """
            SELECT COUNT(p)
            FROM Product p
            WHERE p.available = true
              AND (:categoryId IS NULL OR p.category.id = :categoryId)
              AND (
                    :search IS NULL
                    OR :search = ''
                    OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
              )
              AND (:minPrice IS NULL OR p.price >= :minPrice)
              AND (:maxPrice IS NULL OR p.price <= :maxPrice)
              AND (:minRating IS NULL OR p.rating >= :minRating)
            """
    )
    Page<Product> findAvailableProducts(
        @Param("categoryId") Long categoryId,
        @Param("search") String search,
        @Param("minPrice") BigDecimal minPrice,
        @Param("maxPrice") BigDecimal maxPrice,
        @Param("minRating") BigDecimal minRating,
        Pageable pageable
    );

    boolean existsByImageUrl(String imageUrl);
}
