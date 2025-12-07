package com.example.fynder_backend.controller;

import com.example.fynder_backend.model.*;
import com.example.fynder_backend.repository.UserRepository;
import com.example.fynder_backend.repository.RefreshTokenRepository;
import com.example.fynder_backend.security.JwtUtil;
import com.example.fynder_backend.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.*;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepo;
    private final AuthService authService;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenRepository refreshTokenRepo;

    public AuthController(AuthenticationManager authenticationManager,
                          UserRepository userRepo,
                          AuthService authService,
                          JwtUtil jwtUtil,
                          PasswordEncoder passwordEncoder,
                          RefreshTokenRepository refreshTokenRepo) {
        this.authenticationManager = authenticationManager;
        this.userRepo = userRepo;
        this.authService = authService;
        this.jwtUtil = jwtUtil;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenRepo = refreshTokenRepo;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body, HttpServletResponse response) {
        String email = body.get("email");
        String password = body.get("password");

        // First, fetch the user so we can check active flag before authenticating
        Optional<User> maybeUser = userRepo.findByEmail(email);
        if (maybeUser.isEmpty()) {
            // keep original behavior: invalid credentials style response
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        User user = maybeUser.get();

        // If user is not active, reject login with 403 Forbidden
        if (!user.isActive()) {
            return ResponseEntity.status(403).body(Map.of("error", "Account inactive"));
        }

        // Proceed with authentication (this will throw BadCredentialsException on wrong password)
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, password)
            );
        } catch (BadCredentialsException ex) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        // At this point authentication succeeded and user is active — issue tokens
        String accessToken = jwtUtil.generateAccessToken(email, user.getRole().name());

        // Create refresh token and set cookie
        RefreshToken rt = authService.createRefreshToken(user);

        // Create HttpOnly cookie
        ResponseCookie cookie = ResponseCookie.from("refreshToken", rt.getToken())
                .httpOnly(true)
                .path("/api/auth/refresh")
                .maxAge(7 * 24 * 3600) // 7 days
                .secure(true) // For local dev, keep false; enable in prod with HTTPS
                .sameSite("Lax")
                .build();

        response.setHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return ResponseEntity.ok(Map.of(
                "accessToken", accessToken,
                "role", user.getRole().name(),
                "email", user.getEmail()
        ));
    }


    @GetMapping("/refresh")
    public ResponseEntity<?> refreshToken(@CookieValue(name = "refreshToken", required = false) String refreshTokenCookie,
                                          HttpServletResponse response) {
        if (refreshTokenCookie == null) {
            return ResponseEntity.status(401).body(Map.of("error", "No refresh token"));
        }

        Optional<RefreshToken> found = authService.findByToken(refreshTokenCookie);
        if (found.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid refresh token"));
        }

        RefreshToken rt = found.get();
        if (rt.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepo.delete(rt);
            return ResponseEntity.status(401).body(Map.of("error", "Refresh token expired"));
        }

        User user = rt.getUser();
        // Rotation: delete old token and issue new one
        refreshTokenRepo.delete(rt);
        RefreshToken newRt = authService.createRefreshToken(user);

        ResponseCookie cookie = ResponseCookie.from("refreshToken", newRt.getToken())
                .httpOnly(true)
                .path("/api/auth/refresh")
                .maxAge(7 * 24 * 3600)
                .secure(true)
                .sameSite("Lax")
                .build();
        response.setHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        String accessToken = jwtUtil.generateAccessToken(user.getEmail(), user.getRole().name());
        return ResponseEntity.ok(Map.of("accessToken", accessToken, "role", user.getRole().name(), "email", user.getEmail()));
    }

    @GetMapping("/verify")
    public ResponseEntity<?> verify(@RequestHeader(name = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(401).body(Map.of("error", "Missing Authorization header"));
        }
        String token = authHeader.substring(7);
        if (!jwtUtil.validateToken(token)) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid token"));
        }
        String email = jwtUtil.getEmailFromToken(token);
        String role = jwtUtil.getRoleFromToken(token);
        return ResponseEntity.ok(Map.of("email", email, "role", role));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@CookieValue(name = "refreshToken", required = false) String refreshTokenCookie,
                                    HttpServletResponse response) {
        if (refreshTokenCookie != null) {
            Optional<RefreshToken> opt = authService.findByToken(refreshTokenCookie);
            opt.ifPresent(refreshTokenRepo::delete);
        }
        // Clear cookie
        ResponseCookie cookie = ResponseCookie.from("refreshToken", "")
                .httpOnly(true)
                .path("/api/auth/refresh")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        response.setHeader(HttpHeaders.SET_COOKIE, cookie.toString());
        return ResponseEntity.ok(Map.of("message", "Logged out"));
    }


}
