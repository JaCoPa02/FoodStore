package com.ciiccstore.foodstore.security.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

/**
 * Validates that a string is a valid constant name of the enum class declared
 * by {@link EnumValue#enumClass()}.
 */
public class EnumValueValidator implements ConstraintValidator<EnumValue, String> {

    private Class<?> enumClass;

    @Override
    public void initialize(EnumValue constraintAnnotation) {
        this.enumClass = constraintAnnotation.enumClass();
    }

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null) {
            // null is valid here — use @NotNull/@NotBlank to require a value.
            return true;
        }
        try {
            // Raw-type cast avoids the Java generics limitation of
            // Enum.valueOf(Class<T>, String) with wildcard enum classes.
            @SuppressWarnings("rawtypes")
            Class clazz = enumClass;
            Enum.valueOf(clazz, value);
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
