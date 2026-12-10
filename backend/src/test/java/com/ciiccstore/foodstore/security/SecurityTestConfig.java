package com.ciiccstore.foodstore.security;

import com.ciiccstore.foodstore.security.email.EmailVerificationService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.mockito.Mockito;

/**
 * Test-only configuration: replaces the real {@link EmailVerificationService}
 * with a Mockito mock so no emails are actually sent during tests and
 * verification-code outcomes are controlled by the controller under test.
 */
@Configuration
@Profile("test")
public class SecurityTestConfig {

    @Bean
    @Primary
    public EmailVerificationService emailVerificationService() {
        return Mockito.mock(EmailVerificationService.class);
    }
}
