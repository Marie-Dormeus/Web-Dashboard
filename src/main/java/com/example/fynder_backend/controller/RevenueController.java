package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.RevenueService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/stats")
public class RevenueController {

    private final RevenueService revenueService;

    public RevenueController(RevenueService revenueService) {
        this.revenueService = revenueService;
    }

    @GetMapping("/total-revenue")
    public ResponseEntity<?> getTotalRevenue(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Object total = revenueService.totalRevenue();
        return ResponseEntity.ok(Map.of("total", total, "requestedBy", principal));
    }

    @GetMapping("/revenue-today")
    public ResponseEntity<?> getRevenueToday(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Object today = revenueService.revenueToday();
        return ResponseEntity.ok(Map.of("today", today, "requestedBy", principal));
    }

    @GetMapping("/revenue-last-7")
    public ResponseEntity<?> getRevenueLast7(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Object last7 = revenueService.revenueLast7Days();
        return ResponseEntity.ok(Map.of("last7", last7, "requestedBy", principal));
    }

    @GetMapping("/revenue-percent-change")
    public ResponseEntity<?> getRevenuePercentChange(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> change = revenueService.percentChangeLast7Days();
        change.put("requestedBy", principal);
        return ResponseEntity.ok(change);
    }

    /**
     * Summary: total, today, last7, current, previous, percent, trend
     */
    @GetMapping("/revenue-summary")
    public ResponseEntity<?> getRevenueSummary(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> summary = revenueService.summary();
        summary.put("requestedBy", principal);
        return ResponseEntity.ok(summary);
    }
}
