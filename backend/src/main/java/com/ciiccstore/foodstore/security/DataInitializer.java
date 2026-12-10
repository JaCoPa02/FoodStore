package com.ciiccstore.foodstore.security;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds the initial staff, chef, and admin accounts on application startup.
 * <p>
 * Because {@code AdminController} can only create {@code STAFF} or {@code CHEF}
 * accounts (and requires an existing {@code ADMIN}), there is no API path to
 * create the very first {@code ADMIN} account. This runner bootstraps all three
 * roles so the staff/chef/admin portals can be tested immediately.
 * <p>
 * Accounts are only created when no account with the same email already exists,
 * so re-running the app is idempotent and never overwrites credentials set
 * through the admin UI.
 * <p>
 * All values are overridable via {@code application.properties} / {@code .env}:
 * <ul>
 *   <li>{@code app.seed.admin.email} / {@code app.seed.admin.password}</li>
 *   <li>{@code app.seed.staff.email} / {@code app.seed.staff.password}</li>
 *   <li>{@code app.seed.chef.email} / {@code app.seed.chef.password}</li>
 * </ul>
 */
@Component
@Profile("!test")
public class DataInitializer implements CommandLineRunner {

    @Value("${app.seed.admin.email:admin@foodstore.test}")
    private String adminEmail;

    @Value("${app.seed.admin.password:AdminPass123!}")
    private String adminPassword;

    @Value("${app.seed.staff.email:staff@foodstore.test}")
    private String staffEmail;

    @Value("${app.seed.staff.password:StaffPass123!}")
    private String staffPassword;

    @Value("${app.seed.chef.email:chef@foodstore.test}")
    private String chefEmail;

    @Value("${app.seed.chef.password:ChefPass123!}")
    private String chefPassword;

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedIfAbsent(adminEmail, adminPassword, "System Administrator", AccountRole.ADMIN);
        seedIfAbsent(staffEmail, staffPassword, "Staff Operator", AccountRole.STAFF);
        seedIfAbsent(chefEmail, chefPassword, "Kitchen Chef", AccountRole.CHEF);
    }

    private void seedIfAbsent(
            String email,
            String password,
            String fullName,
            AccountRole role
    ) {
        if (userAccountRepository.existsByEmailIgnoreCase(email)) {
            return;
        }

        UserAccount account = new UserAccount();
        account.setFullName(fullName);
        account.setEmail(email.trim().toLowerCase());
        account.setPassword(passwordEncoder.encode(password));
        account.setRole(role);
        account.setEnabled(true);
        account.setEmailVerified(true); // Seed accounts are pre-verified

        userAccountRepository.save(account);
    }
}
