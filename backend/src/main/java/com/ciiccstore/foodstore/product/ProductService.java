
package com.ciiccstore.foodstore.product;

import com.ciiccstore.foodstore.category.Category;
import com.ciiccstore.foodstore.category.CategoryRepository;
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
import java.util.List;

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
                request.getAvailable() != null ? request.getAvailable() : true
        );
        product.setRating(
                request.getRating() != null ? request.getRating() : BigDecimal.ZERO
        );

        Product saved = productRepository.save(product);

        return toProductResponse(saved);
    }

    @Transactional
    public ProductResponse updateProduct(
            Long id,
            UpdateProductRequest request,
            MultipartFile image
    ) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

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

        if (request.getType() != null) {
            product.setType(request.getType());
        }

        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Category not found."
                    ));

            product.setCategory(category);
        }

        if (request.getAvailable() != null) {
            product.setAvailable(request.getAvailable());
        }

        product.setImageUrl(newImageUrl);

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

    @Transactional
    public ProductResponse removeProductImage(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        String oldImageUrl = product.getImageUrl();

        product.setImageUrl(null);

        Product saved = productRepository.save(product);

        // Delete the Cloudinary image only if no product references it.
        if (oldImageUrl != null) {
            boolean stillReferenced =
                    productRepository.existsByImageUrl(oldImageUrl);

            if (!stillReferenced) {
                fileStorageService.deleteFile(oldImageUrl);
            }
        }

        return toProductResponse(saved);
    }

    @Transactional
    public void deactivateProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        String imageUrl = product.getImageUrl();

        product.setAvailable(false);
        productRepository.save(product);

        // Delete the Cloudinary image only if no product references it.
        if (imageUrl != null) {
            boolean stillReferenced =
                    productRepository.existsByImageUrl(imageUrl);

            if (!stillReferenced) {
                fileStorageService.deleteFile(imageUrl);
            }
        }
    }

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
