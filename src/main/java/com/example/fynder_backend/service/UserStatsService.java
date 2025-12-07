package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class UserStatsService {

    private final JdbcTemplate jdbc;

    public UserStatsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Count all rows in hookup.users
     */
    public long totalUsers() {
        String sql = "SELECT COUNT(*) FROM hookup.users";
        Long count = jdbc.queryForObject(sql, Long.class);
        return count == null ? 0L : count;
    }

    /**
     * Compute growth comparing last 7 days vs previous 7 days.
     * Returns a map with:
     *  - currentCount
     *  - previousCount
     *  - percent (double, 2 decimals)
     *  - trend: "increase" | "neutral" | "decrease"
     */
    public Map<String, Object> weeklyGrowth() {
        String sqlCurrent = "SELECT COUNT(*) FROM hookup.users WHERE created_at >= NOW() - INTERVAL '7 days'";
        String sqlPrev = "SELECT COUNT(*) FROM hookup.users WHERE created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'";

        Long current = jdbc.queryForObject(sqlCurrent, Long.class);
        Long previous = jdbc.queryForObject(sqlPrev, Long.class);

        long currCount = current == null ? 0L : current;
        long prevCount = previous == null ? 0L : previous;

        double percent;
        String trend;
        if (prevCount == 0) {
            if (currCount == 0) {
                percent = 0.0;
                trend = "neutral";
            } else {
                // previous 0, current > 0: treat as 100% increase (can't compute infinite)
                percent = 100.0;
                trend = "increase";
            }
        } else {
            percent = ((currCount - prevCount) * 100.0) / prevCount;
            if (Math.abs(percent) < 0.0001) {
                percent = 0.0;
                trend = "neutral";
            } else if (percent > 0) {
                trend = "increase";
            } else {
                trend = "decrease";
            }
        }

        // round to 2 decimal places
        percent = Math.round(percent * 100.0) / 100.0;

        Map<String, Object> out = new HashMap<>();
        out.put("currentCount", currCount);
        out.put("previousCount", prevCount);
        out.put("percent", percent);
        out.put("trend", trend);
        return out;
    }

    /* ----------------- New helper count methods ----------------- */

    public long countVerified() {
        String sql = "SELECT COUNT(*) FROM hookup.users WHERE is_verified = true";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    public long countOnline() {
        String sql = "SELECT COUNT(*) FROM hookup.users WHERE is_online = true";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    public long countActive() {
        String sql = "SELECT COUNT(*) FROM hookup.users WHERE is_active = true";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    public long countByGender(String gender) {
        // normalize gender compare to upper-case to be resilient
        String sql = "SELECT COUNT(*) FROM hookup.users WHERE UPPER(gender) = ?";
        Long c = jdbc.queryForObject(sql, Long.class, gender == null ? "" : gender.toUpperCase());
        return c == null ? 0L : c;
    }

    public long countJoinedToday() {
        // counts users whose created_at is today (from midnight to midnight)
        String sql = "SELECT COUNT(*) FROM hookup.users WHERE created_at >= CURRENT_DATE AND created_at < CURRENT_DATE + INTERVAL '1 day'";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Summary map containing the new metrics in one shot:
     * - verified
     * - online
     * - active
     * - male
     * - female
     * - joinedToday
     */
    public Map<String, Object> summary() {
        Map<String, Object> m = new HashMap<>();
        m.put("verified", countVerified());
        m.put("online", countOnline());
        m.put("active", countActive());
        m.put("male", countByGender("MALE"));
        m.put("female", countByGender("FEMALE"));
        m.put("joinedToday", countJoinedToday());
        return m;
    }
}
