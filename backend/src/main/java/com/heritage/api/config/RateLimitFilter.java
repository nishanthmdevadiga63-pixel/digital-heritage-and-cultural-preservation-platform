package com.heritage.api.config;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.web.filter.OncePerRequestFilter;

/**
 * A small in-memory limit per network address: slows password guessing on the admin API, code guessing at
 * sign-in, and floods of code requests and survey submissions. Counts reset when the server restarts.
 */
class RateLimitFilter extends OncePerRequestFilter {

    private static final int ADMIN_FAILURES = 10;
    private static final Duration ADMIN_WINDOW = Duration.ofMinutes(15);
    private static final Duration SURVEY_WINDOW = Duration.ofHours(1);
    private static final int CODE_FAILURES = 10;
    private static final int CODE_REQUESTS = 20;
    private static final Duration CODE_WINDOW = Duration.ofMinutes(15);
    private static final int TRACK_REQUESTS = 300;
    private static final Duration TRACK_WINDOW = Duration.ofHours(1);
    private static final int MAX_TRACKED = 10_000;

    private record Window(long resetAt, int count) {
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final int surveyLimit;

    RateLimitFilter(int surveyLimit) {
        this.surveyLimit = surveyLimit;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        String address = request.getRemoteAddr();

        if (path.startsWith("/api/admin")) {
            String key = "admin:" + address;
            if (count(key) >= ADMIN_FAILURES) {
                tooMany(response, "Too many failed logins. Try again in 15 minutes.");
                return;
            }
            chain.doFilter(request, response);
            if (response.getStatus() == HttpServletResponse.SC_UNAUTHORIZED && request.getHeader("Authorization") != null) {
                add(key, ADMIN_WINDOW);
            }
            return;
        }

        if ("POST".equals(request.getMethod()) && path.equals("/api/auth/verify")) {
            String key = "verify:" + address;
            if (count(key) >= CODE_FAILURES) {
                tooMany(response, "Too many wrong codes. Try again in 15 minutes.");
                return;
            }
            chain.doFilter(request, response);
            if (response.getStatus() == HttpServletResponse.SC_UNAUTHORIZED) {
                add(key, CODE_WINDOW);
            }
            return;
        }

        if ("POST".equals(request.getMethod()) && path.equals("/api/auth/code")
                && add("code:" + address, CODE_WINDOW) > CODE_REQUESTS) {
            tooMany(response, "Too many codes requested from this network. Try again in 15 minutes.");
            return;
        }

        // Visit counts: a page load or a place view each send one. Past the limit they are dropped quietly.
        if ("POST".equals(request.getMethod()) && path.startsWith("/api/track/")
                && add("track:" + address, TRACK_WINDOW) > TRACK_REQUESTS) {
            response.setStatus(HttpServletResponse.SC_NO_CONTENT);
            return;
        }

        if ("POST".equals(request.getMethod()) && path.endsWith("/survey/responses")
                && add("survey:" + address, SURVEY_WINDOW) > surveyLimit) {
            tooMany(response, "Too many survey submissions from this network. Try again later.");
            return;
        }
        chain.doFilter(request, response);
    }

    private int count(String key) {
        Window window = windows.get(key);
        return window == null || window.resetAt() < System.currentTimeMillis() ? 0 : window.count();
    }

    private int add(String key, Duration length) {
        long now = System.currentTimeMillis();
        if (windows.size() > MAX_TRACKED) {
            windows.values().removeIf(window -> window.resetAt() < now);
        }
        return windows.merge(key, new Window(now + length.toMillis(), 1),
                (old, fresh) -> old.resetAt() < now ? fresh : new Window(old.resetAt(), old.count() + 1)).count();
    }

    private void tooMany(HttpServletResponse response, String detail) throws IOException {
        response.setStatus(429);
        response.setContentType("application/problem+json");
        response.getWriter().write("{\"status\":429,\"title\":\"Too Many Requests\",\"detail\":\"" + detail + "\"}");
    }
}
