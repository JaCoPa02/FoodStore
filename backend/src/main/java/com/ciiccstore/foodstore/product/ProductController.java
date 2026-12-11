
package com.ciiccstore.foodstore.product;

import com.ciiccstore.foodstore.product.dto.CreateProductRequest;
import com.ciiccstore.foodstore.product.dto.ProductPageResponse;
import com.ciiccstore.foodstore.product.dto.ProductResponse;
import com.ciiccstore.foodstore.product.dto.UpdateProductRequest;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/products")
    public ProductPageResponse getProducts(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) BigDecimal minRating,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size,
            @RequestParam(defaultValue = "popular") String sort
    ) {
        return productService.getAvailableProducts(
                categoryId,
                search,
                minPrice,
                maxPrice,
                minRating,
                page,
                size,
                sort
        );
    }

    @GetMapping("/products/{id}")
    public ProductResponse getProduct(@PathVariable Long id) {
        return productService.getProductById(id);
    }

    // ========================================================================
    // STAFF / ADMIN PRODUCT LISTING
    // ========================================================================

    @GetMapping("/staff/products")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public List<ProductResponse> getStaffProducts() {
        return productService.getAllProducts();
    }

    @GetMapping("/admin/products")
    @PreAuthorize("hasRole('ADMIN')")
    public List<ProductResponse> getAdminProducts() {
        return productService.getAllProducts();
    }

    // ========================================================================
    // PRODUCT MANAGEMENT
    // STAFF / ADMIN ONLY — CHEF IS EXCLUDED
    //
    // Image is uploaded as multipart part "image".
    // Product fields are sent as JSON part "request".
    // ========================================================================

    @PostMapping(
            value = "/products",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ProductResponse> createProduct(
            @Valid @RequestPart("request") CreateProductRequest request,
            @RequestPart(value = "image", required = false) MultipartFile image
    ) {
        ProductResponse created = productService.createProduct(
                request,
                image
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping(
            value = "/products/{id}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable Long id,
            @Valid @RequestPart("request") UpdateProductRequest request,
            @RequestPart(value = "image", required = false) MultipartFile image
    ) {
        ProductResponse updated = productService.updateProduct(
                id,
                request,
                image
        );

        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/products/{id}/image")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ProductResponse> removeProductImage(
            @PathVariable Long id
    ) {
        ProductResponse updated =
                productService.removeProductImage(id);

        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<Map<String, String>> deactivateProduct(
            @PathVariable Long id
    ) {
        productService.deactivateProduct(id);

        return ResponseEntity.ok(
                Map.of("message", "Product deactivated.")
        );
    }
}
