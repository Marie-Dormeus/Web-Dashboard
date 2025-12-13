package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.UsersService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
public class UsersController {

    private final UsersService usersService;

    public UsersController(UsersService usersService) {
        this.usersService = usersService;
    }

    /**
     * GET /api/analytics/users
     * Params:
     *   - filter (optional): today, yesterday, last_7_days, this_week, this_month, active_recent, verified, all
     *   - limit (optional): default 15
     *   - offset (optional): default 0
     *
     * Requires authentication (JWT in Authorization header)
     */
    @GetMapping("/users")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getUsers(
            @RequestParam(name = "filter", required = false) String filter,
            @RequestParam(name = "limit", defaultValue = "15") int limit,
            @RequestParam(name = "offset", defaultValue = "0") int offset
    ) {
        try {
            UsersService.UsersResult res = usersService.getUsers(filter, limit, offset);
            return ResponseEntity.ok(res);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch users"));
        }
    }

    /**
     * GET /api/analytics/users/{id}/photos
     * Returns a JSON object with "photos": [ { "photo_url": "...", "full_url": "https://app.fyndr.live/uploads/..." }, ... ]
     *
     * Requires authentication
     */
    @GetMapping("/users/{id}/photos")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getUserPhotos(@PathVariable("id") Long id) {
        try {
            var photos = usersService.getUserPhotos(id);
            return ResponseEntity.ok(Map.of("photos", photos));
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch user photos"));
        }
    }
}
