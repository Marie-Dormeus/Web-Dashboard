package com.example.fynder_backend.controller;

import com.example.fynder_backend.service.ConversationStatsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/stats")
public class ConversationStatsController {

    private final ConversationStatsService statsService;

    public ConversationStatsController(ConversationStatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/total-conversations")
    public ResponseEntity<?> getTotalConversations(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long total = statsService.totalConversations();
        return ResponseEntity.ok(Map.of("total", total, "requestedBy", principal));
    }

    @GetMapping("/conversations-weekly-growth")
    public ResponseEntity<?> getWeeklyGrowth(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        Map<String, Object> growth = statsService.weeklyGrowth();
        growth.put("requestedBy", principal);
        return ResponseEntity.ok(growth);
    }

    /**
     * NEW: total messages endpoint
     */
    @GetMapping("/total-messages")
    public ResponseEntity<?> getTotalMessages(Authentication authentication) {
        String principal = (authentication != null) ? String.valueOf(authentication.getPrincipal()) : null;
        long total = statsService.totalMessages();
        return ResponseEntity.ok(Map.of("total", total, "requestedBy", principal));
    }
}
