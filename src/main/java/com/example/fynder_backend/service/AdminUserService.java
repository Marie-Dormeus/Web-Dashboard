package com.example.fynder_backend.service;

import com.example.fynder_backend.model.User;
import com.example.fynder_backend.model.UserRole;
import com.example.fynder_backend.repository.RefreshTokenRepository;
import com.example.fynder_backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class AdminUserService {
    private final UserRepository userRepo;
    private final RefreshTokenRepository refreshTokenRepo;
    private final PasswordEncoder passwordEncoder;

    public AdminUserService(UserRepository userRepo,
                            RefreshTokenRepository refreshTokenRepo,
                            PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.refreshTokenRepo = refreshTokenRepo;
        this.passwordEncoder = passwordEncoder;
    }

    public User createUser(String email, String rawPassword, UserRole role) {
        if (userRepo.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already exists");
        }
        User u = new User();
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setActive(true);
        return userRepo.save(u);
    }

    public List<User> getAllUsers() {
        return userRepo.findAll();
    }

    public Optional<User> findById(Long id) {
        return userRepo.findById(id);
    }

    /**
     * Delete refresh tokens (bulk delete by user_id) then delete the user.
     * Both operations run in the same transaction so either both succeed or both rollback.
     */
    @Transactional
    public void deleteUser(Long id) {
        if (!userRepo.existsById(id)) {
            throw new IllegalArgumentException("User not found");
        }

        // Bulk delete tokens in one DML statement
        int removed = refreshTokenRepo.deleteByUserId(id);
        // optional: log removed (e.g. logger.info("Removed {} tokens for user {}", removed, id));

        // Now delete the user. Using deleteById avoids an extra select to re-fetch the entity.
        userRepo.deleteById(id);
    }

    public User setActive(Long id, boolean active) {
        User u = userRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("User not found"));
        u.setActive(active);
        return userRepo.save(u);
    }
}
