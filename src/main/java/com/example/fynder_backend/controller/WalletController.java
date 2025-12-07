package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.WalletService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/wallet")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    /**
     * Summary endpoint — requires an authenticated user (Authentication must be present).
     * Returns totals and week comparisons for both actual and pending coins.
     *
     * JSON shape (keys):
     * - totalActual, totalPending
     * - lastWeekActual, lastWeekPending
     * - prevWeekActual, prevWeekPending
     * - percentActual, percentPending  (double)
     * - trendActual, trendPending (increase|neutral|decrease)
     * - requestedBy
     */
    @GetMapping("/summary")
    public ResponseEntity<?> getSummary(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("error", "unauthenticated"));
        }
        String principal = String.valueOf(authentication.getPrincipal());
        Map<String, Object> summary = walletService.summary();
        summary.put("requestedBy", principal);
        return ResponseEntity.ok(summary);
    }

    /**
     * Convenience endpoint returning only the totals for actual and pending coins.
     */
    @GetMapping("/total-coins")
    public ResponseEntity<?> getTotalCoins(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("error", "unauthenticated"));
        }
        String principal = String.valueOf(authentication.getPrincipal());
        long totalActual = walletService.totalActualCoins();
        long totalPending = walletService.totalPendingCoins();
        return ResponseEntity.ok(Map.of(
                "totalActual", totalActual,
                "totalPending", totalPending,
                "requestedBy", principal
        ));
    }
}
