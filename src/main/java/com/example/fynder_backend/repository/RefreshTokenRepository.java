package com.example.fynder_backend.repository;

import com.example.fynder_backend.model.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
    Optional<RefreshToken> findByToken(String token);

    /**
     * Bulk delete tokens by user id (executes a single DML DELETE).
     * Use this instead of deleteByUser(User) to avoid first selecting entities.
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM RefreshToken r WHERE r.user.id = :userId")
    int deleteByUserId(@Param("userId") Long userId);

    /**
     * Keep this if other code uses it — it will still work but may select then delete.
     */
    int deleteByUser(com.example.fynder_backend.model.User user);
}
