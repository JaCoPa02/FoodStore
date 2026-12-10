package com.ciiccstore.foodstore.product;

import static org.assertj.core.api.Assertions.assertThat;

import com.ciiccstore.foodstore.category.Category;
import com.ciiccstore.foodstore.category.CategoryRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.IntStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class ProductPaginationTest {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    private Category category;

    @Test
    void newProductDefaultsRatingToZero() {
        // A freshly constructed product (as done in ProductService.createProduct)
        // must default its rating to 0 rather than null, so rating-based sorting
        // is deterministic and new products tie-break consistently by id.
        Product product = new Product();
        product.setName("New Product");
        product.setDescription("desc");
        product.setPrice(BigDecimal.TEN);
        product.setType(ProductType.SINGLE);
        product.setAvailable(true);
        product.setCategory(category);

        assertThat(product.getRating()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @BeforeEach
    void setUp() {
        productRepository.deleteAll();
        categoryRepository.deleteAll();

        category = new Category();
        category.setName("Pantry");
        category.setDescription("Test category");
        category.setActive(true);
        category = categoryRepository.saveAndFlush(category);
    }

    private Product saveProduct(String name, BigDecimal price) {
        Product product = new Product();
        product.setName(name);
        product.setDescription("desc for " + name);
        product.setPrice(price);
        product.setImageUrl("/images/" + name.toLowerCase().replace(' ', '-') + ".png");
        product.setType(ProductType.SINGLE);
        product.setRating(BigDecimal.valueOf(4.5));
        product.setAvailable(true);
        product.setCategory(category);
        return productRepository.saveAndFlush(product);
    }

    @Test
    void totalElementsIsConsistentAcrossPages() {
        // 9 products, several sharing the same name to create sort ties.
        saveProduct("Apple", BigDecimal.valueOf(1.00));
        saveProduct("Apple", BigDecimal.valueOf(2.00));
        saveProduct("Apple", BigDecimal.valueOf(3.00));
        saveProduct("Banana", BigDecimal.valueOf(1.00));
        saveProduct("Banana", BigDecimal.valueOf(2.00));
        saveProduct("Cherry", BigDecimal.valueOf(1.00));
        saveProduct("Cherry", BigDecimal.valueOf(2.00));
        saveProduct("Cherry", BigDecimal.valueOf(3.00));
        saveProduct("Date", BigDecimal.valueOf(1.00));

        int size = 3;
        Page<Product> page0 = productRepository.findAvailableProducts(
                null, null, null, null, null, PageRequest.of(0, size, Sort.by("name").ascending().and(Sort.by("id").ascending())));
        Page<Product> page1 = productRepository.findAvailableProducts(
                null, null, null, null, null, PageRequest.of(1, size, Sort.by("name").ascending().and(Sort.by("id").ascending())));
        Page<Product> page2 = productRepository.findAvailableProducts(
                null, null, null, null, null, PageRequest.of(2, size, Sort.by("name").ascending().and(Sort.by("id").ascending())));

        System.out.println("page0 totalElements=" + page0.getTotalElements()
                + " totalPages=" + page0.getTotalPages()
                + " contentIds=" + ids(page0.getContent()));
        System.out.println("page1 totalElements=" + page1.getTotalElements()
                + " totalPages=" + page1.getTotalPages()
                + " contentIds=" + ids(page1.getContent()));
        System.out.println("page2 totalElements=" + page2.getTotalElements()
                + " totalPages=" + page2.getTotalPages()
                + " contentIds=" + ids(page2.getContent()));

        // The total count must be identical on every page.
        assertThat(page0.getTotalElements()).isEqualTo(9);
        assertThat(page1.getTotalElements()).isEqualTo(9);
        assertThat(page2.getTotalElements()).isEqualTo(9);

        assertThat(page0.getTotalPages()).isEqualTo(3);
        assertThat(page1.getTotalPages()).isEqualTo(3);
        assertThat(page2.getTotalPages()).isEqualTo(3);

        // No product id may appear on more than one page.
        List<Long> allIds = IntStream.range(0, 3)
                .mapToObj(i -> productRepository.findAvailableProducts(
                        null, null, null, null, null,
                        PageRequest.of(i, size, Sort.by("name").ascending().and(Sort.by("id").ascending()))).getContent())
                .flatMap(List::stream)
                .map(Product::getId)
                .toList();
        assertThat(allIds).hasSize((int) allIds.stream().distinct().count());
    }

    @Test
    void totalElementsMatchesRepositoryCount() {
        saveProduct("Alpha", BigDecimal.valueOf(1.00));
        saveProduct("Beta", BigDecimal.valueOf(2.00));
        saveProduct("Gamma", BigDecimal.valueOf(3.00));

        long directCount = productRepository.count();
        Page<Product> page = productRepository.findAvailableProducts(
                null, null, null, null, null, PageRequest.of(0, 6, Sort.by("name").ascending().and(Sort.by("id").ascending())));

        assertThat(page.getTotalElements()).isEqualTo(directCount);
    }

    private List<Long> ids(List<Product> products) {
        return products.stream().map(Product::getId).toList();
    }
}
