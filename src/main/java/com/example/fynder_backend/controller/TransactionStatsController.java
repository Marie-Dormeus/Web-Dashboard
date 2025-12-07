package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.TransactionStatsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/transactions")
public class TransactionStatsController {

    private final TransactionStatsService statsService;

    public TransactionStatsController(TransactionStatsService statsService) {
        this.statsService = statsService;
    }

    /**
     * GET /api/admin/transactions/withdrawals-list?limit=100
     * Returns recent withdrawal transactions (list).
     */
    @GetMapping("/withdrawals-list")
    public ResponseEntity<?> withdrawalsList(@RequestParam(name = "limit", defaultValue = "100") int limit,
                                             Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        var list = statsService.listWithdrawals(limit);
        return ResponseEntity.ok(Map.of("transactions", list, "requestedBy", principal));
    }

    /**
     * GET /api/admin/transactions/withdrawals-weekly-growth
     * Returns sums for current week, previous week, percent and trend.
     */
    @GetMapping("/withdrawals-weekly-growth")
    public ResponseEntity<?> withdrawalsWeeklyGrowth(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> growth = statsService.withdrawalsWeeklyGrowth();
        growth.put("requestedBy", principal);
        return ResponseEntity.ok(growth);
    }

    /**
     * GET /api/admin/transactions/withdrawals-summary?limit=100
     * Returns overall totals, weekly growth and recent withdrawals list.
     */
    @GetMapping("/withdrawals-summary")
    public ResponseEntity<?> withdrawalsSummary(@RequestParam(name = "limit", defaultValue = "100") int limit,
                                                Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> summary = statsService.withdrawalsSummary(limit);
        summary.put("requestedBy", principal);
        return ResponseEntity.ok(summary);
    }
}
