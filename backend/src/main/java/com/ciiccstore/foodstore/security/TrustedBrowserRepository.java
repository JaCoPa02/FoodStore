package com.ciiccstore.foodstore.security;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

/**
 * Repository for {@link TrustedBrowser} records.
 */
@Repository
public interface TrustedBrowserRepository extends JpaRepository<TrustedBrowser, String> {

    Optional<TrustedBrowser> findByEmailAndDeviceId(String email, String deviceId);

    @Query("SELECT t FROM TrustedBrowser t WHERE t.email = ?1 AND t.expiresAt > ?2")
    List<TrustedBrowser> findByEmailAndExpiresAtAfter(String email, LocalDateTime now);

    void deleteByEmailAndDeviceId(String email, String deviceId);

    void deleteByExpiresAtBefore(LocalDateTime now);
}
