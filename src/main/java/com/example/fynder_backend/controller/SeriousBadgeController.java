package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.SeriousBadgeService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/badges")
public class SeriousBadgeController {

    private final SeriousBadgeService service;

    public SeriousBadgeController(SeriousBadgeService service) {
        this.service = service;
    }

    /**
     * GET /api/badges/serious?phone=123
     *
     * Returns:
     * {
     *   totalCount: number,        // all active holders
     *   filteredCount: number,     // active holders matching phone (if provided)
     *   users: [{ username, phoneNumber, seriousBadgeExpiresAt, status }, ...]
     * }
     */
    @GetMapping("/serious")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getSeriousBadgeUsers(
            @RequestParam(name = "phone", required = false) String phone
    ) {
        try {
            Map<String, Object> res = service.fetchActiveSeriousBadgeUsers(phone);
            return ResponseEntity.ok(res);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch serious badge users"));
        }
    }
}
