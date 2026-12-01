package com.ciiccstore.foodstore.product;

import com.ciiccstore.foodstore.category.Category;
import com.ciiccstore.foodstore.category.CategoryRepository;
import com.ciiccstore.foodstore.product.dto.CategoryResponse;
import com.ciiccstore.foodstore.product.dto.ProductResponse;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class ProductController {

    private final ProductService productService;
    private final CategoryRepository categoryRepository;

    public ProductController(
            ProductService productService,
            CategoryRepository categoryRepository
    ) {
        this.productService = productService;
        this.categoryRepository = categoryRepository;
    }

    @GetMapping("/products")
    public List<ProductResponse> getProducts(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String search
    ) {
        return productService.getAvailableProducts(categoryId, search);
    }

    @GetMapping("/products/{id}")
    public ProductResponse getProduct(@PathVariable Long id) {
        return productService.getProductById(id);
    }

    @GetMapping("/categories")
    public List<CategoryResponse> getCategories() {

        return categoryRepository
                .findByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::toCategoryResponse)
                .toList();
    }

    private CategoryResponse toCategoryResponse(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getDescription()
        );
    }
}