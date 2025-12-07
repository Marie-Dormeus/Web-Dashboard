package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.MatchStatsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/stats")
public class MatchStatsController {

    private final MatchStatsService matchStatsService;

    public MatchStatsController(MatchStatsService matchStatsService) {
        this.matchStatsService = matchStatsService;
    }

    @GetMapping("/total-matches")
    public ResponseEntity<?> getTotalMatches(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long total = matchStatsService.totalActiveMatches();
        return ResponseEntity.ok(Map.of("total", total, "requestedBy", principal));
    }

    @GetMapping("/matches-weekly-growth")
    public ResponseEntity<?> getMatchesWeeklyGrowth(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> growth = matchStatsService.weeklyGrowth();
        growth.put("requestedBy", principal);
        return ResponseEntity.ok(growth);
    }

    /* ----------------- New endpoints ----------------- */

    @GetMapping("/pending-total")
    public ResponseEntity<?> getPendingTotal(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long count = matchStatsService.countPending();
        return ResponseEntity.ok(Map.of("count", count, "requestedBy", principal));
    }

    @GetMapping("/completed-total")
    public ResponseEntity<?> getCompletedTotal(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long count = matchStatsService.countCompleted();
        return ResponseEntity.ok(Map.of("count", count, "requestedBy", principal));
    }

    @GetMapping("/today-matches")
    public ResponseEntity<?> getTodayMatches(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long count = matchStatsService.countTodayMatched();
        return ResponseEntity.ok(Map.of("count", count, "requestedBy", principal));
    }

    /**
     * Summary endpoint returning all match-related counts in one response (recommended for the frontend).
     */
    @GetMapping("/matches-summary")
    public ResponseEntity<?> getMatchesSummary(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> summary = matchStatsService.summaryMatches();
        summary.put("requestedBy", principal);
        return ResponseEntity.ok(summary);
    }
}
