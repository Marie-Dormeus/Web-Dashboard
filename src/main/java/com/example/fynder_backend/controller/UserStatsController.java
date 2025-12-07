package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.UserStatsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/stats")
public class UserStatsController {

    private final UserStatsService statsService;

    public UserStatsController(UserStatsService statsService) {
        this.statsService = statsService;
    }

    /**
     * Returns total users in hookup.users
     * Requires authentication (controller is under /api/admin/** and your SecurityConfig requires auth).
     */
    @GetMapping("/total-users")
    public ResponseEntity<?> getTotalUsers(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;

        long total = statsService.totalUsers();
        return ResponseEntity.ok(Map.of(
                "total", total,
                "requestedBy", principal
        ));
    }

    /**
     * Returns weekly growth: currentCount, previousCount, percent, trend.
     */
    @GetMapping("/users-weekly-growth")
    public ResponseEntity<?> getWeeklyGrowth(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> growth = statsService.weeklyGrowth();
        growth.put("requestedBy", principal);
        return ResponseEntity.ok(growth);
    }

    /* ----------------- New endpoints ----------------- */

    @GetMapping("/verified-total")
    public ResponseEntity<?> getVerifiedTotal(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long count = statsService.countVerified();
        return ResponseEntity.ok(Map.of("count", count, "requestedBy", principal));
    }

    @GetMapping("/online-total")
    public ResponseEntity<?> getOnlineTotal(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long count = statsService.countOnline();
        return ResponseEntity.ok(Map.of("count", count, "requestedBy", principal));
    }

    @GetMapping("/active-total")
    public ResponseEntity<?> getActiveTotal(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long count = statsService.countActive();
        return ResponseEntity.ok(Map.of("count", count, "requestedBy", principal));
    }

    /**
     * Gender count: call like /api/admin/stats/gender-count?gender=MALE
     */
    @GetMapping("/gender-count")
    public ResponseEntity<?> getGenderCount(@RequestParam(name = "gender") String gender,
                                            Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long count = statsService.countByGender(gender);
        return ResponseEntity.ok(Map.of("gender", gender, "count", count, "requestedBy", principal));
    }

    /**
     * Joined today count
     */
    @GetMapping("/joined-today")
    public ResponseEntity<?> getJoinedToday(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long count = statsService.countJoinedToday();
        return ResponseEntity.ok(Map.of("count", count, "requestedBy", principal));
    }

    /**
     * Summary endpoint returning all counts in one response (recommended for the frontend).
     */
    @GetMapping("/summary")
    public ResponseEntity<?> getSummary(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> summary = statsService.summary();
        summary.put("requestedBy", principal);
        return ResponseEntity.ok(summary);
    }
}
