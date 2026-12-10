package com.ciiccstore.foodstore.config;

import javax.sql.DataSource;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Ensures the database schema matches the JPA entity mappings on startup.
 *
 * The {@code email_verifications.purpose} column is mapped as
 * {@code VARCHAR(20)} in {@link com.ciiccstore.foodstore.security.email.EmailVerification}
 * using {@code @Enumerated(EnumType.STRING)}, which stores enum names such as
 * {@code REGISTRATION} (12 chars) and {@code EMAIL_CHANGE} (11 chars). MySQL's
 * {@code ddl-auto=update} does not reliably widen existing VARCHAR columns, so
 * older databases may still have a narrower column (e.g. VARCHAR(10)) that
 * truncates {@code EMAIL_CHANGE} with {@code Data truncated for column 'purpose'}.
 *
 * This initializer widens the column on every startup so the application can
 * store all {@link com.ciiccstore.foodstore.security.email.EmailVerificationPurpose}
 * values without schema drift. The ALTER is executed with plain JDBC (no
 * Spring-managed transaction) so that dialects which do not support the MySQL
 * {@code MODIFY COLUMN} syntax (e.g. H2 used in tests) fail silently instead of
 * marking a transaction rollback-only.
 */
@Component
public class DatabaseSchemaInitializer implements CommandLineRunner {

    private final DataSource dataSource;

    public DatabaseSchemaInitializer(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(String... args) {
        // Widen the purpose column to accommodate all EmailVerificationPurpose
        // enum names. Hibernate creates the column with the correct length on
        // fresh schemas, so this is primarily for existing MySQL databases where
        // ddl-auto=update does not widen VARCHAR columns. DDL auto-commits on
        // MySQL, so no explicit transaction is needed.
        try (var conn = dataSource.getConnection();
             var st = conn.createStatement()) {
            st.execute(
                    "ALTER TABLE email_verifications MODIFY COLUMN purpose VARCHAR(20)");
        } catch (Exception ignored) {
            // The column may already be the correct width, or this dialect may not
            // support the MySQL MODIFY COLUMN syntax (e.g. H2). Non-fatal.
        }
    }
}
