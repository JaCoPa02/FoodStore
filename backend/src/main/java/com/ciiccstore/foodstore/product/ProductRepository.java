package com.ciiccstore.foodstore.product;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("""
            SELECT p
            FROM Product p
            WHERE p.available = true
              AND (:categoryId IS NULL OR p.category.id = :categoryId)
              AND (
                    :search IS NULL
                    OR :search = ''
                    OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
                  )
            ORDER BY p.name ASC
            """)
    List<Product> findAvailableProducts(
            @Param("categoryId") Long categoryId,
            @Param("search") String search
    );
}