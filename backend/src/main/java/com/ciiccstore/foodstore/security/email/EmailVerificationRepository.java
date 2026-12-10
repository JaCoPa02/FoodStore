
package com.ciiccstore.foodstore.security.email;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface EmailVerificationRepository
        extends JpaRepository<EmailVerification, Long> {

    List<EmailVerification> findByEmailAndPurposeAndUsedFalseOrderByCreatedAtDesc(
            String email,
            EmailVerificationPurpose purpose
    );

    Optional<EmailVerification> findFirstByEmailAndPurposeOrderByCreatedAtDesc(
            String email,
            EmailVerificationPurpose purpose
    );

    boolean existsByEmailAndPurposeAndUsedFalseAndExpiryAtAfter(
            String email,
            EmailVerificationPurpose purpose,
            LocalDateTime after
    );

    boolean existsByEmailAndPurposeAndUsedTrue(
            String email,
            EmailVerificationPurpose purpose
    );

    /**
     * Immediately deletes all previous verification records for this
     * email and purpose before a replacement code is inserted.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            DELETE FROM EmailVerification e
            WHERE e.email = :email
              AND e.purpose = :purpose
            """)
    int deleteByEmailAndPurpose(
            @Param("email") String email,
            @Param("purpose") EmailVerificationPurpose purpose
    );
}
