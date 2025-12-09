package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.LocationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.Map;

@RestController
@RequestMapping("/api/locations")
public class LocationController {

    private final LocationService svc;

    public LocationController(LocationService svc) {
        this.svc = svc;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> listAll() {
        try {
            Map<String, Object> payload = svc.getAllUsersForMap();
            return ResponseEntity.ok(payload);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch locations"));
        }
    }

    @GetMapping("/search")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> search(@RequestParam("q") String q) {
        try {
            Map<String, Object> payload = svc.searchUsersForMap(q);
            return ResponseEntity.ok(payload);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Search failed"));
        }
    }

    // NOTE: top-regions endpoint removed per request.
}
