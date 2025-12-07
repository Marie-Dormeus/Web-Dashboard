package com.example.fynder_backend.dating;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dating/users")
public class DatingUserController {

    private final DatingUserService service;

    public DatingUserController(DatingUserService service) {
        this.service = service;
    }

    /**
     * GET /api/dating/users
     * supports:
     *  - ?recent=true&limit=#
     *  - ?search=term&limit=#
     */
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean recent,
            @RequestParam(required = false, defaultValue = "20") Integer limit
    ) {
        try {
            List<Map<String, Object>> rows = service.listUsers(search, recent != null && recent, limit);
            return ResponseEntity.ok(rows);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to list users"));
        }
    }

    /**
     * GET /api/dating/users/{id}
     * returns user row
     */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getUser(@PathVariable("id") long id) {
        try {
            Map<String, Object> user = service.getUser(id);
            if (user == null) return ResponseEntity.notFound().build();
            return ResponseEntity.ok(user);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to get user"));
        }
    }

    @GetMapping("/{id}/photos")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getPhotos(@PathVariable("id") long id) {
        try {
            List<Map<String, Object>> photos = service.getPhotos(id);
            return ResponseEntity.ok(photos);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch photos"));
        }
    }

    @GetMapping("/{id}/stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getStats(@PathVariable("id") long id) {
        try {
            Map<String, Object> stats = service.getMatchStats(id);
            return ResponseEntity.ok(stats);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch stats"));
        }
    }

    @GetMapping("/{id}/transactions")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getTransactions(@PathVariable("id") long id) {
        try {
            List<Map<String, Object>> tx = service.getTransactions(id);
            return ResponseEntity.ok(tx);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch transactions"));
        }
    }

    @GetMapping("/{id}/matches")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getMatches(@PathVariable("id") long id) {
        try {
            List<Map<String, Object>> matches = service.getMatchesInitiatedBy(id);
            return ResponseEntity.ok(matches);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch matches"));
        }
    }

    @GetMapping("/{id}/wallet")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getWallet(@PathVariable("id") long id) {
        try {
            Map<String, Object> wallet = service.getWalletByUserId(id);
            if (wallet == null) {
                // return empty object so frontend can handle absence
                return ResponseEntity.ok(Map.of());
            }
            return ResponseEntity.ok(wallet);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Failed to fetch wallet"));
        }
    }
}
