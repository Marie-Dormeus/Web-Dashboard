package com.example.fynder_backend.service;

import com.example.fynder_backend.model.*;
import com.example.fynder_backend.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepo;
    private final RefreshTokenRepository refreshTokenRepo;
    private final PasswordEncoder passwordEncoder;

    @Value("${jwt.refreshTokenExpirationMs}")
    private long refreshTokenDurationMs;

    public AuthService(UserRepository userRepo, RefreshTokenRepository refreshTokenRepo, PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.refreshTokenRepo = refreshTokenRepo;
        this.passwordEncoder = passwordEncoder;
    }

    public Optional<User> findByEmail(String email) {
        return userRepo.findByEmail(email);
    }

    public RefreshToken createRefreshToken(User user) {
        String token = UUID.randomUUID().toString();
        RefreshToken rt = new RefreshToken();
        rt.setToken(token);
        rt.setUser(user);
        rt.setExpiryDate(Instant.now().plusMillis(refreshTokenDurationMs));
        refreshTokenRepo.save(rt);
        return rt;
    }

    public Optional<RefreshToken> findByToken(String token) {
        return refreshTokenRepo.findByToken(token);
    }

    public int deleteByUser(User user) {
        return refreshTokenRepo.deleteByUser(user);
    }
}
