package com.example.fynder_backend.analytics;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analytics;

    public AnalyticsController(AnalyticsService analytics) {
        this.analytics = analytics;
    }

    /**
     * GET /api/analytics/growth
     * Returns monthly signup growth data for the most recent 8 months (including current month).
     *
     * Requires authentication (JWT in Authorization header)
     */
    @GetMapping("/growth")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getGrowth() {
        try {
            AnalyticsService.GrowthResult res = analytics.computeGrowthLast8Months();
            return ResponseEntity.ok(res);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to compute analytics"));
        }
    }
}
