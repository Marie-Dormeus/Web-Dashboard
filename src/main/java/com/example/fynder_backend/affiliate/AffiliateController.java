package com.example.fynder_backend.affiliate;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/affiliate")
public class AffiliateController {

    private final AffiliateService affiliateService;

    public AffiliateController(AffiliateService affiliateService) {
        this.affiliateService = affiliateService;
    }

    /**
     * GET /api/affiliate/summary?filter=Last 7 Days
     * Returns totals for actual_coins and pending_commission for the requested period.
     */
    @GetMapping("/summary")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> getSummary(@RequestParam(name = "filter", defaultValue = "Last 7 Days") String filter) {
        try {
            AffiliateService.SummaryResult res = affiliateService.computeSummary(filter);
            return ResponseEntity.ok(res);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to compute affiliate summary"));
        }
    }

    /**
     * GET /api/affiliate/list?filter=Last 7 Days&page=1&size=10&phone=2547...
     * Returns paginated list of wallet rows joined with users.username and phone_number
     */
    @GetMapping("/list")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> listAffiliates(
            @RequestParam(name = "filter", defaultValue = "Last 7 Days") String filter,
            @RequestParam(name = "page", defaultValue = "1") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "phone", required = false) String phone
    ) {
        try {
            AffiliateService.PagedResult res = affiliateService.listAffiliates(filter, page, size, phone);
            return ResponseEntity.ok(res);
        } catch (Exception ex) {
            ex.printStackTrace();
            return ResponseEntity.status(500).body(java.util.Map.of("error", "Failed to fetch affiliates"));
        }
    }
}
