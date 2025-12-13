package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.ReportsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reports")
public class ReportsController {

    private final ReportsService reports;

    public ReportsController(ReportsService reports) {
        this.reports = reports;
    }

    // 1. Month-on-month signups (last 8 months including current)
    @GetMapping("/growth")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getSignupGrowth() {
        try {
            return ResponseEntity.ok(reports.computeSignupGrowthLast8Months());
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to compute signup growth"));
        }
    }

    // 2. Average total spend per person (month on month)
    @GetMapping("/spend-per-person")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getAvgSpendPerPerson() {
        try {
            return ResponseEntity.ok(reports.computeAverageSpendPerPersonLast8Months());
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to compute spend-per-person"));
        }
    }

    // 3. Gender report (counts and spend by gender)
    @GetMapping("/gender-report")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getGenderReport() {
        try {
            return ResponseEntity.ok(reports.computeGenderReport());
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to compute gender report"));
        }
    }

    // 4. Age bracket spending
    @GetMapping("/age-bracket-spend")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getAgeBracketSpend() {
        try {
            return ResponseEntity.ok(reports.computeAgeBracketSpend());
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to compute age-bracket spend"));
        }
    }
}
