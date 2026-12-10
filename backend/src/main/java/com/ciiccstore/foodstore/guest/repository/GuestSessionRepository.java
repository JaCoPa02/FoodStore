
package com.ciiccstore.foodstore.guest.repository;

import com.ciiccstore.foodstore.guest.entity.GuestSession;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface GuestSessionRepository
        extends JpaRepository<GuestSession, String> {

    @Query(
            value = "SELECT * FROM guest_sessions WHERE id = :id FOR UPDATE",
            nativeQuery = true
    )
    Optional<GuestSession> findByIdForUpdate(@Param("id") String id);
}
