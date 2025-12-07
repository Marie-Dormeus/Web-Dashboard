package com.example.fynder_backend.user;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserAggregateService userService;

    public UserController(UserAggregateService userService) {
        this.userService = userService;
    }

    @GetMapping("/most-recent")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getMostRecentUser() {
        try {
            var user = userService.findMostRecentUser();
            if (user == null) return ResponseEntity.notFound().build();
            return ResponseEntity.ok(user);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "failed to fetch most recent user"));
        }
    }

    @GetMapping("/search")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> searchUser(@RequestParam("query") String query) {
        try {
            var user = userService.findByUsernameOrPhone(query);
            if (user == null) return ResponseEntity.notFound().build();
            return ResponseEntity.ok(user);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "failed to search user"));
        }
    }

    @GetMapping("/{id}/aggregate")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getAggregate(@PathVariable("id") Long id) {
        try {
            var agg = userService.buildAggregateForUser(id);
            if (agg == null) return ResponseEntity.notFound().build();
            return ResponseEntity.ok(agg);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "failed to fetch aggregate"));
        }
    }
}
