package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.FinanceAnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/finance")
public class FinanceAnalyticsController {

    private final FinanceAnalyticsService service;

    public FinanceAnalyticsController(FinanceAnalyticsService service) {
        this.service = service;
    }

    /**
     * GET /api/finance/c2b-total?filter=Today
     * Returns total sum of trans_amount in hookup.c2b_transactions in the selected date range.
     *
     * Requires authentication (JWT in Authorization header)
     */
    @GetMapping("/c2b-total")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getC2BTotal(@RequestParam(name = "filter", defaultValue = "Last 7 Days") String filter) {
        try {
            java.math.BigDecimal sum = service.getC2bTotal(filter);
            return ResponseEntity.ok(java.util.Map.of("total", sum));
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to fetch C2B total"));
        }
    }

    /**
     * GET /api/finance/transactions/stats?filter=Last 7 Days
     * Returns total transaction count and completed transaction count in range.
     */
    @GetMapping("/transactions/stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getTransactionStats(@RequestParam(name = "filter", defaultValue = "Last 7 Days") String filter) {
        try {
            FinanceAnalyticsService.TransactionStats stats = service.getTransactionStats(filter);
            return ResponseEntity.ok(stats);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to fetch transaction stats"));
        }
    }

    /**
     * GET /api/finance/transactions/list?filter=Last 7 Days
     * Returns list of transactions with status = "COMPLETED" joined with users (username, phone_number)
     */
    @GetMapping("/transactions/list")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getCompletedTransactions(@RequestParam(name = "filter", defaultValue = "Last 7 Days") String filter,
                                                      @RequestParam(name = "limit", defaultValue = "500") int limit) {
        try {
            java.util.List<java.util.Map<String, Object>> rows = service.getCompletedTransactions(filter, Math.min(limit, 2000));
            return ResponseEntity.ok(java.util.Map.of("rows", rows));
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to fetch transactions"));
        }
    }
}
