package com.ciiccstore.foodstore.admin;

import com.ciiccstore.foodstore.customer.AccountRole;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.customer.UserAccountRepository;
import com.ciiccstore.foodstore.admin.dto.AdminAccountRequest;
import com.ciiccstore.foodstore.admin.dto.AdminAccountResponse;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    /**
     * List all user accounts.
     */
    @GetMapping("/accounts")
    public List<AdminAccountResponse> listAccounts() {
        return adminService.listAccounts();
    }

    /**
     * Get a single account's details.
     */
    @GetMapping("/accounts/{id}")
    public AdminAccountResponse getAccount(@PathVariable Long id) {
        return adminService.getAccount(id);
    }

    /**
     * Create a STAFF or CHEF account. Only ADMIN can use this endpoint.
     * Public registration (via /api/auth/register) can only create CUSTOMER accounts.
     */
    @PostMapping("/accounts")
    public AdminAccountResponse createAccount(@RequestBody AdminAccountRequest request) {
        return adminService.createAccount(request);
    }

    /**
     * Update account details (fullName, email, role, enabled).
     */
    @PutMapping("/accounts/{id}")
    public AdminAccountResponse updateAccount(
            @PathVariable Long id,
            @RequestBody AdminAccountRequest request
    ) {
        return adminService.updateAccount(id, request);
    }

    /**
     * Deactivate an account (set enabled = false). Not a hard delete.
     */
    @DeleteMapping("/accounts/{id}")
    public Map<String, String> deactivateAccount(@PathVariable Long id) {
        adminService.deactivateAccount(id);
        return Map.of("message", "Account deactivated.");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(
            IllegalArgumentException exception
    ) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", exception.getMessage()));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleResponseStatus(
            ResponseStatusException exception
    ) {
        return ResponseEntity
                .status(exception.getStatusCode())
                .body(Map.of("message", exception.getReason()));
    }
}
