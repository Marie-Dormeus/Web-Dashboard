package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.ActivityService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/analytics")
public class ActivitiesController {

    private final ActivityService activityService;

    public ActivitiesController(ActivityService activityService) {
        this.activityService = activityService;
    }

    /**
     * GET /api/analytics/activities?limit=2&before=<ISO instant optional>
     * Requires authentication (JWT in Authorization header)
     */
    @GetMapping("/activities")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getRecentActivities(
            @RequestParam(name = "limit", defaultValue = "2") int limit,
            @RequestParam(name = "before", required = false) String before
    ) {
        try {
            Instant beforeInstant = null;
            if (before != null && !before.isBlank()) {
                beforeInstant = Instant.parse(before);
            }
            ActivityService.RecentActivitiesResult res = activityService.getRecentActivities(limit, beforeInstant);
            return ResponseEntity.ok(res);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to fetch recent activities"));
        }
    }
}
