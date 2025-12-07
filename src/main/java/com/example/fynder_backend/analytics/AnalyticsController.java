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
     * GET /api/analytics/growth?filter=Today
     * filter must be one of the select values: Today, Yesterday, Last 7 Days, Last 14 days, Last 30 Days, Last 60 Days,
     * Last 90 Days, Last 6 Months, Last Year
     *
     * Requires authentication (JWT in Authorization header)
     */
    @GetMapping("/growth")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getGrowth(@RequestParam(name = "filter", defaultValue = "Last 7 Days") String filter) {
        try {
            AnalyticsService.GrowthResult res = analytics.computeGrowth(filter);
            return ResponseEntity.ok(res);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to compute analytics"));
        }
    }
}
