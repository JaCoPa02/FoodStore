package com.ciiccstore.foodstore.product;

import com.ciiccstore.foodstore.product.dto.CreateProductRequest;
import com.ciiccstore.foodstore.product.dto.ProductPageResponse;
import com.ciiccstore.foodstore.product.dto.ProductResponse;
import com.ciiccstore.foodstore.product.dto.UpdateProductRequest;
import com.ciiccstore.foodstore.product.storage.FileStorageService;

import jakarta.validation.Valid;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ProductController {

    private final ProductService productService;
    private final FileStorageService fileStorageService;

    public ProductController(ProductService productService, FileStorageService fileStorageService) {
        this.productService = productService;
        this.fileStorageService = fileStorageService;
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
                categoryId, search, minPrice, maxPrice, minRating, page, size, sort
        );
    }

    @GetMapping("/products/{id}")
    public ProductResponse getProduct(@PathVariable Long id) {
        return productService.getProductById(id);
    }

    // ========================================================================
    // STAFF / ADMIN PRODUCT LISTING (all products, including inactive)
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
    // PRODUCT MANAGEMENT (staff/admin only — CHEF is excluded)
    // Image is uploaded as a multipart file part named "image";
    // the remaining fields are sent as a JSON part named "request".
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
        ProductResponse created = productService.createProduct(request, image);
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
        ProductResponse updated = productService.updateProduct(id, request, image);
        return ResponseEntity.ok(updated);
    }

    /**
     * Remove the image from a product (sets imageUrl to null and deletes the
     * stored file only if no other product references it).
     */
    @PatchMapping("/products/{id}/image")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ProductResponse> removeProductImage(@PathVariable Long id) {
        ProductResponse updated = productService.removeProductImage(id);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<Map<String, String>> deactivateProduct(@PathVariable Long id) {
        productService.deactivateProduct(id);
        return ResponseEntity.ok(Map.of("message", "Product deactivated."));
    }

    // ========================================================================
    // SECURE IMAGE SERVING
    // ========================================================================

    /**
     * Serves a stored product image with security headers. The filename is a
     * server-generated UUID, so there is no path-traversal risk.
     */
    @GetMapping("/images/{filename:.+}")
    public ResponseEntity<Resource> serveImage(@PathVariable String filename) {
        // Extract just the filename to prevent path traversal.
        String safeName = org.springframework.util.StringUtils.cleanPath(filename);
        if (safeName.contains("/") || safeName.contains("\\") || safeName.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        Path imagePath = fileStorageService.getRootLocation().resolve(safeName);

        Resource resource;
        try {
            resource = new UrlResource(imagePath.toUri());
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }

        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }

        // Determine content type from file extension.
        String contentType = "application/octet-stream";
        String lower = safeName.toLowerCase();
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            contentType = "image/jpeg";
        } else if (lower.endsWith(".png")) {
            contentType = "image/png";
        } else if (lower.endsWith(".webp")) {
            contentType = "image/webp";
        }

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, contentType)
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                .body(resource);
    }
}
