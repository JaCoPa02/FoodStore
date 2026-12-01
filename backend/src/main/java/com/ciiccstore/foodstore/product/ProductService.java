package com.ciiccstore.foodstore.product;

import com.ciiccstore.foodstore.category.Category;
import com.ciiccstore.foodstore.product.dto.BundleItemResponse;
import com.ciiccstore.foodstore.product.dto.CategoryResponse;
import com.ciiccstore.foodstore.product.dto.ProductResponse;
import com.ciiccstore.foodstore.product.dto.ProductSummaryResponse;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAvailableProducts(
            Long categoryId,
            String search
    ) {
        return productRepository
                .findAvailableProducts(categoryId, search)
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