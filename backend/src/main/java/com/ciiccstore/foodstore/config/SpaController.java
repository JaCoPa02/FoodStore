
package com.ciiccstore.foodstore.config;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Controller
public class SpaController {

    @GetMapping({
            "/",
            "/{path:[^\\.]*}",
            "/**/{path:[^\\.]*}"
    })
    public String forwardToReact(HttpServletRequest request) {

        String path = request.getRequestURI();

        // Never forward backend or infrastructure routes to React.
        if (path.equals("/api")
                || path.startsWith("/api/")
                || path.equals("/ws")
                || path.startsWith("/ws/")
                || path.equals("/actuator")
                || path.startsWith("/actuator/")
                || path.equals("/error")) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND
            );
        }

        return "forward:/index.html";
    }
}
