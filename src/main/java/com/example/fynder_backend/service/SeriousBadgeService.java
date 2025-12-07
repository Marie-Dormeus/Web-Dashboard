package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class SeriousBadgeService {

    private final JdbcTemplate jdbc;

    public SeriousBadgeService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Returns a Map with:
     * - "totalCount": total number of users with has_serious_badge = true AND is_active = true (unfiltered)
     * - "filteredCount": number of users matching the optional phone filter (still active)
     * - "users": List<Map> of users (username, phoneNumber, seriousBadgeExpiresAt, status)
     *
     * Optional phone search is a case-insensitive partial match (ILIKE).
     */
    public Map<String, Object> fetchActiveSeriousBadgeUsers(String phone) {
        // total count (active holders)
        String totalSql = "SELECT COUNT(*) FROM hookup.users WHERE has_serious_badge = true AND is_active = true";
        Long totalCount = jdbc.queryForObject(totalSql, Long.class);

        // Build filtered SQL dynamically to optionally include phone search
        StringBuilder usersSql = new StringBuilder();
        usersSql.append("SELECT username, phone_number, serious_badge_expires_at ")
                .append("FROM hookup.users ")
                .append("WHERE has_serious_badge = true ")
                .append("  AND is_active = true ");

        List<Object> params = new ArrayList<>();
        if (phone != null && !phone.trim().isEmpty()) {
            usersSql.append(" AND phone_number ILIKE ? ");
            params.add("%" + phone.trim() + "%");
        }

        usersSql.append(" ORDER BY serious_badge_expires_at ASC");

        List<Map<String, Object>> rows = jdbc.queryForList(usersSql.toString(), params.toArray());

        // filtered count (same conditions)
        StringBuilder countSql = new StringBuilder();
        countSql.append("SELECT COUNT(*) FROM hookup.users ")
                .append("WHERE has_serious_badge = true ")
                .append("  AND is_active = true ");
        List<Object> countParams = new ArrayList<>();
        if (phone != null && !phone.trim().isEmpty()) {
            countSql.append(" AND phone_number ILIKE ? ");
            countParams.add("%" + phone.trim() + "%");
        }
        Long filteredCount = jdbc.queryForObject(countSql.toString(), countParams.toArray(), Long.class);

        // Build tidy user list (Map per user) and compute status (Active/Expired)
        Instant now = Instant.now();
        List<Map<String, Object>> users = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            Map<String, Object> u = new HashMap<>();
            u.put("username", r.get("username"));
            u.put("phoneNumber", r.get("phone_number"));

            Object ts = r.get("serious_badge_expires_at");
            Instant expiresInstant = null;
            if (ts instanceof java.sql.Timestamp) {
                expiresInstant = ((java.sql.Timestamp) ts).toInstant();
                u.put("seriousBadgeExpiresAt", expiresInstant.toString());
            } else if (ts != null) {
                // fallback: keep string representation
                u.put("seriousBadgeExpiresAt", ts.toString());
            } else {
                u.put("seriousBadgeExpiresAt", null);
            }

            // Compute status: Active if expiry in future OR expiry is null, otherwise Expired
            String status = "Active";
            if (expiresInstant != null && !expiresInstant.isAfter(now)) {
                status = "Expired";
            }
            u.put("status", status);

            users.add(u);
        }

        Map<String, Object> res = new HashMap<>();
        res.put("totalCount", totalCount == null ? 0L : totalCount);
        res.put("filteredCount", filteredCount == null ? 0L : filteredCount);
        res.put("users", users);
        return res;
    }
}
