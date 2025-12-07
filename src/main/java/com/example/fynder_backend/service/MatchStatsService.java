package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class MatchStatsService {

    private final JdbcTemplate jdbc;

    public MatchStatsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Count active matches. Definition used: rows in hookup.matches where is_mutual_match = true.
     */
    public long totalActiveMatches() {
        String sql = "SELECT COUNT(*) FROM hookup.matches WHERE is_mutual_match = true";
        Long count = jdbc.queryForObject(sql, Long.class);
        return count == null ? 0L : count;
    }

    /**
     * Weekly growth for matches created in the last 7 days vs previous 7 days.
     * Returns: currentCount, previousCount, percent, trend
     */
    public Map<String, Object> weeklyGrowth() {
        String sqlCurrent = "SELECT COUNT(*) FROM hookup.matches WHERE created_at >= NOW() - INTERVAL '7 days'";
        String sqlPrev = "SELECT COUNT(*) FROM hookup.matches WHERE created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'";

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

        percent = Math.round(percent * 100.0) / 100.0;

        Map<String, Object> out = new HashMap<>();
        out.put("currentCount", currCount);
        out.put("previousCount", prevCount);
        out.put("percent", percent);
        out.put("trend", trend);
        return out;
    }

    /* ----------------- New helper count methods ----------------- */

    /**
     * Pending total: status = 'PENDING'
     */
    public long countPending() {
        String sql = "SELECT COUNT(*) FROM hookup.matches WHERE status = 'PENDING'";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Completed total: determined by is_chat_unlocked = true
     */
    public long countCompleted() {
        String sql = "SELECT COUNT(*) FROM hookup.matches WHERE is_chat_unlocked = true";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Today matches total: status = 'MATCHED' and created today (CURRENT_DATE)
     */
    public long countTodayMatched() {
        String sql = "SELECT COUNT(*) FROM hookup.matches WHERE status = 'MATCHED' AND created_at >= CURRENT_DATE AND created_at < CURRENT_DATE + INTERVAL '1 day'";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Summary map for frontend convenience:
     * - totalActive
     * - currentCount, previousCount, percent, trend (from weeklyGrowth)
     * - pending
     * - completed
     * - todayMatched
     */
    public Map<String, Object> summaryMatches() {
        Map<String, Object> out = new HashMap<>();
        out.put("totalActive", totalActiveMatches());

        Map<String, Object> growth = weeklyGrowth();
        out.putAll(growth); // currentCount, previousCount, percent, trend

        out.put("pending", countPending());
        out.put("completed", countCompleted());
        out.put("todayMatched", countTodayMatched());
        return out;
    }
}
