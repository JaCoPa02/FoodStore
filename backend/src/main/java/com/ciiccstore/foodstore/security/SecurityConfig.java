package com.ciiccstore.foodstore.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;


@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            CsrfTokenRepository csrfTokenRepository,
            SecurityHeadersFilter securityHeadersFilter
    ) throws Exception {

        http
                .cors(cors -> cors.configurationSource(
                        corsConfigurationSource
                ))

                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository)
                        .csrfTokenRequestHandler(csrfTokenRequestHandler())
                )

                .sessionManagement(session -> session
                        .sessionCreationPolicy(
                                SessionCreationPolicy.IF_REQUIRED
                        )
                        .sessionFixation(fixation ->
                                fixation.changeSessionId()
                        )
                )

                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)

                .addFilterBefore(
                        securityHeadersFilter,
                        org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class
                )

                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler(
                                (request, response, authentication) ->
                                        response.setStatus(
                                                HttpStatus.NO_CONTENT.value()
                                        )
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(HttpMethod.OPTIONS, "/**")
                        .permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/products",
                                "/api/products/**",
                                "/api/categories",
                                "/api/categories/**",
                                "/api/images/**"
                        ).permitAll()

                        // Guest session bootstrap.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/guest-session/current"
                        ).permitAll()

                        // Guest cart endpoints validate the HttpOnly cookie
                        // inside GuestSessionService.
                        .requestMatchers("/api/cart/**")
                        .permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/register",
                                "/api/auth/login",
                                "/api/auth/verify-code",
                                "/api/auth/resend-code"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/auth/csrf"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/auth/me"
                        ).authenticated()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/orders"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/orders/*/pickup-code"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/orders/*"
                        ).permitAll()

                        // WebSocket / STOMP endpoint for real-time order updates.
                        // Permit-all so guests (no session) can connect. Ownership
                        // is enforced client-side: guests only subscribe to orders
                        // whose order code they know.
                        .requestMatchers("/ws/**").permitAll()

                        // Customer self-service endpoints: customers manage their
                        // own account, but admins can also access customer data
                        // (orders, cart) for oversight.
                        .requestMatchers("/api/customer/**")
                        .hasAnyRole("CUSTOMER", "ADMIN")

                        .requestMatchers("/api/staff/**")
                        .hasAnyRole("STAFF", "ADMIN")

                        .requestMatchers("/api/chef/**")
                        .hasAnyRole("CHEF", "ADMIN")

                        .requestMatchers("/api/admin/**")
                        .hasRole("ADMIN")

                        .anyRequest().authenticated()
                )

                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(
                                (request, response, authException) ->
                                        response.sendError(
                                                HttpStatus.UNAUTHORIZED.value()
                                        )
                        )
                        .accessDeniedHandler(
                                (request, response, accessDeniedException) ->
                                        response.sendError(
                                                HttpStatus.FORBIDDEN.value()
                                        )
                        )
                );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:5173")
        );

        configuration.setAllowedMethods(
                List.of(
                        "GET",
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE",
                        "OPTIONS"
                )
        );

        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/api/**", configuration);

        return source;
    }

    @Bean
    public CsrfTokenRepository csrfTokenRepository() {

        CookieCsrfTokenRepository repository =
                CookieCsrfTokenRepository.withHttpOnlyFalse();

        repository.setCookiePath("/");
        // CSRF cookie must be readable by JavaScript (X-XSRF-TOKEN header) but
        // is marked SameSite=Strict so it is never sent cross-site, and Secure
        // in production (HTTPS) so it is never sent over cleartext.
        repository.setCookieCustomizer(builder -> builder
                .secure(Boolean.parseBoolean(
                        System.getProperty("app.session.cookie-secure", "false")
                ))
                .sameSite("Strict")
        );

        return repository;
    }

    @Bean
    public CsrfTokenRequestHandler csrfTokenRequestHandler() {

        CsrfTokenRequestAttributeHandler handler =
                new CsrfTokenRequestAttributeHandler();

        // csrfRequestAttributeName defaults to "_csrf" (non-null), which causes
        // CsrfTokenRequestAttributeHandler.handle() to short-circuit and never
        // invoke deferredCsrfToken.get(). Without that call,
        // RepositoryDeferredCsrfToken.init() → saveToken() is never reached,
        // so the XSRF-TOKEN cookie is never written on GET responses where CSRF
        // protection is not required. Setting it to null forces getParameterName()
        // to be evaluated during handle(), which triggers get() → saveToken(),
        // so the cookie is set on every response. The _csrf request attribute is
        // still populated because getParameterName() returns "_csrf".
        handler.setCsrfRequestAttributeName(null);

        return handler;
    }

    @Bean
    public SecurityHeadersFilter securityHeadersFilter() {
        return new SecurityHeadersFilter();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration
    ) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new org.springframework.security.web.context
                .HttpSessionSecurityContextRepository();
    }
}