package com.ciiccstore.foodstore.security.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Repeatable;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Constrains a {@link String} to be a valid constant name of the given enum
 * class (case-sensitive, matching {@link Enum#valueOf(Class, String)}).
 * <p>
 * A {@code null} value is considered valid; use {@code @NotNull} or
 * {@code @NotBlank} in combination when a value is required.
 */
@Documented
@Constraint(validatedBy = EnumValueValidator.class)
@Target({ ElementType.FIELD, ElementType.PARAMETER })
@Retention(RetentionPolicy.RUNTIME)
@Repeatable(EnumValue.List.class)
public @interface EnumValue {

    String message() default "Invalid value.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    /** The enum class whose constant names are accepted. */
    Class<?> enumClass();

    @Documented
    @Target({ ElementType.FIELD, ElementType.PARAMETER })
    @Retention(RetentionPolicy.RUNTIME)
    @interface List {
        EnumValue[] value();
    }
}
