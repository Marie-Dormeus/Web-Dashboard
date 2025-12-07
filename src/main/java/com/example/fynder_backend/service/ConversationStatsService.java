package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class ConversationStatsService {

    private final JdbcTemplate jdbc;

    public ConversationStatsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Count all rows in hookup.conversations
     */
    public long totalConversations() {
        String sql = "SELECT COUNT(*) FROM hookup_chat.conversations";
        Long count = jdbc.queryForObject(sql, Long.class);
        return count == null ? 0L : count;
    }

    /**
     * Compute growth comparing last 7 days vs previous 7 days for conversations created_at
     * Returns currentCount, previousCount, percent, trend
     */
    public Map<String, Object> weeklyGrowth() {
        String sqlCurrent = "SELECT COUNT(*) FROM hookup_chat.conversations WHERE created_at >= NOW() - INTERVAL '7 days'";
        String sqlPrev = "SELECT COUNT(*) FROM hookup_chat.conversations WHERE created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'";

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

    /**
     * NEW: Count total messages from hookup_chat.messages
     */
    public long totalMessages() {
        String sql = "SELECT COUNT(*) FROM hookup_chat.messages";
        Long count = jdbc.queryForObject(sql, Long.class);
        return count == null ? 0L : count;
    }
}
