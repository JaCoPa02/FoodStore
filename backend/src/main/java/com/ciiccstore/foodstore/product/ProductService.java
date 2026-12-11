package com.ciiccstore.foodstore.product;

import com.ciiccstore.foodstore.category.Category;
import com.ciiccstore.foodstore.category.CategoryRepository;
import com.ciiccstore.foodstore.product.dto.BundleItemRequest;
import com.ciiccstore.foodstore.product.dto.BundleItemResponse;
import com.ciiccstore.foodstore.product.dto.CategoryResponse;
import com.ciiccstore.foodstore.product.dto.CreateProductRequest;
import com.ciiccstore.foodstore.product.dto.ProductPageResponse;
import com.ciiccstore.foodstore.product.dto.ProductResponse;
import com.ciiccstore.foodstore.product.dto.ProductSummaryResponse;
import com.ciiccstore.foodstore.product.dto.UpdateProductRequest;
import com.ciiccstore.foodstore.product.storage.FileStorageService;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final FileStorageService fileStorageService;

    public ProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            FileStorageService fileStorageService
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public ProductPageResponse getAvailableProducts(
            Long categoryId,
            String search,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            BigDecimal minRating,
            int page,
            int size,
            String sort
    ) {
        Sort sortOrder = switch (sort) {
            case "price-low" ->
                    Sort.by("price").ascending().and(Sort.by("id").ascending());
            case "price-high" ->
                    Sort.by("price").descending().and(Sort.by("id").ascending());
            case "rating" ->
                    Sort.by("rating").descending().and(Sort.by("id").ascending());
            default ->
                    Sort.by("name").ascending().and(Sort.by("id").ascending());
        };

        Pageable pageable = PageRequest.of(page, size, sortOrder);

        Page<Product> productPage = productRepository.findAvailableProducts(
                categoryId, search, minPrice, maxPrice, minRating, pageable
        );

        List<ProductResponse> content = productPage.getContent()
                .stream()
                .map(this::toProductResponse)
                .toList();

        return new ProductPageResponse(
                content,
                productPage.getNumber(),
                productPage.getSize(),
                productPage.getTotalElements(),
                productPage.getTotalPages(),
                productPage.hasNext(),
                productPage.hasPrevious()
        );
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts() {
        return productRepository.findAll()
                .stream()
                .map(this::toProductResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        return toProductResponse(product);
    }

    // ========================================================================
    // CREATE PRODUCT
    // ========================================================================

    @Transactional
    public ProductResponse createProduct(
            CreateProductRequest request,
            MultipartFile image
    ) {
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Category not found."
                ));

        List<BundleItem> bundleItems = new ArrayList<>();

        if (request.getType() == ProductType.BUNDLE) {
            bundleItems = resolveBundleItems(
                    request.getBundleItems(),
                    null
            );
        } else if (request.getBundleItems() != null
                && !request.getBundleItems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only bundle products can contain bundle items."
            );
        }

        String imageUrl = null;

        if (image != null && !image.isEmpty()) {
            imageUrl = fileStorageService.saveFile(image);
        }

        Product product = new Product();

        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setImageUrl(imageUrl);
        product.setType(request.getType());
        product.setCategory(category);

        product.setAvailable(
                request.getAvailable() != null
                        ? request.getAvailable()
                        : true
        );

        product.setRating(
                request.getRating() != null
                        ? request.getRating()
                        : BigDecimal.ZERO
        );

        Product saved = productRepository.save(product);

        if (!bundleItems.isEmpty()) {
            for (BundleItem bundleItem : bundleItems) {
                bundleItem.setBundle(saved);
                saved.getBundleItems().add(bundleItem);
            }

            saved = productRepository.save(saved);
        }

        return toProductResponse(saved);
    }

    // ========================================================================
    // UPDATE PRODUCT
    // ========================================================================

    @Transactional
    public ProductResponse updateProduct(
            Long id,
            UpdateProductRequest request,
            MultipartFile image
    ) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        ProductType resultingType = request.getType() != null
                ? request.getType()
                : product.getType();

        List<BundleItem> replacementBundleItems = null;

        if (resultingType == ProductType.BUNDLE) {

            if (request.getBundleItems() != null) {
                replacementBundleItems = resolveBundleItems(
                        request.getBundleItems(),
                        product.getId()
                );
            } else if (
                    product.getType() != ProductType.BUNDLE
                            || product.getBundleItems().isEmpty()
            ) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "A bundle must contain at least one product."
                );
            }

        } else if (
                request.getBundleItems() != null
                        && !request.getBundleItems().isEmpty()
        ) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only bundle products can contain bundle items."
            );
        }

        if (request.getName() != null) {
            product.setName(request.getName());
        }

        if (request.getDescription() != null) {
            product.setDescription(request.getDescription());
        }

        if (request.getPrice() != null) {
            product.setPrice(request.getPrice());
        }

        String oldImageUrl = product.getImageUrl();
        String newImageUrl = oldImageUrl;

        if (image != null && !image.isEmpty()) {
            newImageUrl = fileStorageService.saveFile(image);
        }

        product.setType(resultingType);

        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(
                    request.getCategoryId()
            ).orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Category not found."
            ));

            product.setCategory(category);
        }

        if (request.getAvailable() != null) {
            product.setAvailable(request.getAvailable());
        }

        product.setImageUrl(newImageUrl);

        // A SINGLE product cannot retain bundle components.
        if (resultingType == ProductType.SINGLE) {
            product.getBundleItems().clear();
        }

        // Replace bundle contents only when the request supplies them.
        if (replacementBundleItems != null) {
            product.getBundleItems().clear();

            for (BundleItem bundleItem : replacementBundleItems) {
                bundleItem.setBundle(product);
                product.getBundleItems().add(bundleItem);
            }
        }

        Product saved = productRepository.save(product);

        // Delete the old Cloudinary image only if no product references it.
        if (oldImageUrl != null && !oldImageUrl.equals(newImageUrl)) {
            boolean stillReferenced =
                    productRepository.existsByImageUrl(oldImageUrl);

            if (!stillReferenced) {
                fileStorageService.deleteFile(oldImageUrl);
            }
        }

        return toProductResponse(saved);
    }

    // ========================================================================
    // BUNDLE VALIDATION AND COMPONENT RESOLUTION
    // ========================================================================

    private List<BundleItem> resolveBundleItems(
            List<BundleItemRequest> requests,
            Long bundleProductId
    ) {
        if (requests == null || requests.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A bundle must contain at least one product."
            );
        }

        List<BundleItem> result = new ArrayList<>();
        Set<Long> selectedProductIds = new HashSet<>();

        for (BundleItemRequest request : requests) {

            if (request == null
                    || request.getProductId() == null
                    || request.getQuantity() == null
                    || request.getQuantity() < 1) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Each bundle item must have a product and a quantity of at least 1."
                );
            }

            Long componentId = request.getProductId();

            if (bundleProductId != null
                    && bundleProductId.equals(componentId)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "A product cannot contain itself."
                );
            }

            if (!selectedProductIds.add(componentId)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate products are not allowed in a bundle."
                );
            }

            Product component = productRepository.findById(componentId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Bundle component product not found: " + componentId
                    ));

            if (component.getType() != ProductType.SINGLE) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Only SINGLE products can be included in a bundle: "
                                + component.getName()
                );
            }

            result.add(new BundleItem(
                    null,
                    component,
                    request.getQuantity()
            ));
        }

        return result;
    }

    // ========================================================================
    // REMOVE PRODUCT IMAGE
    // ========================================================================

    @Transactional
    public ProductResponse removeProductImage(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        String oldImageUrl = product.getImageUrl();

        product.setImageUrl(null);

        Product saved = productRepository.save(product);

        if (oldImageUrl != null) {
            boolean stillReferenced =
                    productRepository.existsByImageUrl(oldImageUrl);

            if (!stillReferenced) {
                fileStorageService.deleteFile(oldImageUrl);
            }
        }

        return toProductResponse(saved);
    }

    // ========================================================================
    // DEACTIVATE PRODUCT
    // ========================================================================

    @Transactional
    public void deactivateProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        String imageUrl = product.getImageUrl();

        product.setAvailable(false);
        productRepository.save(product);

        if (imageUrl != null) {
            boolean stillReferenced =
                    productRepository.existsByImageUrl(imageUrl);

            if (!stillReferenced) {
                fileStorageService.deleteFile(imageUrl);
            }
        }
    }

    // ========================================================================
    // RESPONSE MAPPING
    // ========================================================================

    private ProductResponse toProductResponse(Product product) {

        CategoryResponse categoryResponse = null;

        Category category = product.getCategory();

        if (category != null) {
            categoryResponse = new CategoryResponse(
                    category.getId(),
                    category.getName(),
                    category.getDescription()
            );
        }

        List<BundleItemResponse> bundleItems =
                product.getBundleItems()
                        .stream()
                        .map(bundleItem -> {
                            Product item = bundleItem.getItem();

                            ProductSummaryResponse itemResponse =
                                    new ProductSummaryResponse(
                                            item.getId(),
                                            item.getName(),
                                            item.getPrice(),
                                            item.getImageUrl()
                                    );

                            return new BundleItemResponse(
                                    bundleItem.getId(),
                                    itemResponse,
                                    bundleItem.getQuantity()
                            );
                        })
                        .toList();

        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getImageUrl(),
                product.getType(),
                product.getRating(),
                product.getAvailable(),
                categoryResponse,
                bundleItems
        );
    }
}