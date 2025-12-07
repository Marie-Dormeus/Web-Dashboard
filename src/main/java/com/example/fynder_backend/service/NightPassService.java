package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Service to return active users who currently hold a night pass.
 * Active = has_night_pass = true AND is_active = true
 */
@Service
public class NightPassService {

    private final JdbcTemplate jdbc;

    public NightPassService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static class UserDTO {
        public String username;
        public String phoneNumber;
        public String nightPassExpiresAt; // ISO string (or null)
        public String status; // "Active" or "Expired"
    }

    public static class ActiveNightPassResult {
        public long totalCount; // total active users with has_night_pass = true AND is_active = true
        public List<UserDTO> users = new ArrayList<>();
    }

    /**
     * Returns active night-pass holders (no date filtering). Optional phone partial search.
     */
    public ActiveNightPassResult getActiveNightPassUsers(String phone) {
        // Build SQL with optional phone filter
        StringBuilder sql = new StringBuilder();
        sql.append("SELECT username, phone_number, night_pass_expires_at ")
                .append("FROM hookup.users ")
                .append("WHERE has_night_pass = true ")
                .append("  AND is_active = true ");

        List<Object> params = new ArrayList<>();

        if (phone != null && !phone.trim().isEmpty()) {
            sql.append(" AND phone_number ILIKE ? ");
            params.add("%" + phone.trim() + "%");
        }

        sql.append(" ORDER BY night_pass_expires_at ASC");

        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());

        ActiveNightPassResult result = new ActiveNightPassResult();

        Instant now = Instant.now();
        for (Map<String, Object> row : rows) {
            UserDTO dto = new UserDTO();
            dto.username = (String) row.get("username");
            dto.phoneNumber = (String) row.get("phone_number");

            Object tsObj = row.get("night_pass_expires_at");
            if (tsObj instanceof java.sql.Timestamp) {
                Instant expires = ((java.sql.Timestamp) tsObj).toInstant();
                dto.nightPassExpiresAt = expires.toString();
                dto.status = expires.isAfter(now) ? "Active" : "Expired";
            } else if (tsObj != null) {
                // fallback to string representation
                try {
                    dto.nightPassExpiresAt = tsObj.toString();
                    dto.status = "Active"; // unknown parse -> treat as active
                } catch (Exception ignored) {
                    dto.nightPassExpiresAt = null;
                    dto.status = "Active";
                }
            } else {
                dto.nightPassExpiresAt = null;
                dto.status = "Active"; // no expiry recorded -> treat as active
            }

            result.users.add(dto);
        }

        // total count of active users where has_night_pass = true AND is_active = true
        Long total = jdbc.queryForObject(
                "SELECT COUNT(1) FROM hookup.users WHERE has_night_pass = true AND is_active = true",
                Long.class
        );
        result.totalCount = total != null ? total.longValue() : 0L;

        return result;
    }
}
