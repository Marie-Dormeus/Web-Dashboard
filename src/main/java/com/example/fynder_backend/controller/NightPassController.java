package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.NightPassService;
import com.example.fynder_backend.service.NightPassService.ActiveNightPassResult;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class NightPassController {

    private final NightPassService nightPassService;

    public NightPassController(NightPassService nightPassService) {
        this.nightPassService = nightPassService;
    }

    /**
     * GET /api/nightpass?phone=123
     * Returns active night-pass holders (has_night_pass = true AND is_active = true)
     * Optional phone parameter performs a case-insensitive partial match on phone_number.
     */
    @GetMapping("/nightpass")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getNightPassUsers(
            @RequestParam(name = "phone", required = false) String phone
    ) {
        try {
            ActiveNightPassResult res = nightPassService.getActiveNightPassUsers(phone);
            return ResponseEntity.ok(res);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to fetch active night pass users"));
        }
    }
}
