package com.ciiccstore.foodstore.category.dto;

import jakarta.validation.constraints.Size;

/**
 * Request DTO for updating an existing category (staff/admin only).
 * All fields are optional.
 */
public class UpdateCategoryRequest {

    @Size(max = 100)
    private String name;

    @Size(max = 500)
    private String description;

    private Boolean active;

    public UpdateCategoryRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}
