package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

@Service
public class RevenueService {

    private final JdbcTemplate jdbc;

    public RevenueService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Total revenue (sum of trans_amount) from hookup.c2b_transactions
     */
    public BigDecimal totalRevenue() {
        String sql = "SELECT SUM(trans_amount) FROM hookup.c2b_transactions";
        BigDecimal sum = jdbc.queryForObject(sql, BigDecimal.class);
        return sum == null ? BigDecimal.ZERO : sum;
    }

    /**
     * Revenue today (created_at between midnight and next midnight)
     */
    public BigDecimal revenueToday() {
        String sql = "SELECT SUM(trans_amount) FROM hookup.c2b_transactions " +
                "WHERE created_at >= CURRENT_DATE AND created_at < CURRENT_DATE + INTERVAL '1 day'";
        BigDecimal sum = jdbc.queryForObject(sql, BigDecimal.class);
        return sum == null ? BigDecimal.ZERO : sum;
    }

    /**
     * Revenue for the last 7 days (NOW() - 7 days to now)
     */
    public BigDecimal revenueLast7Days() {
        String sql = "SELECT SUM(trans_amount) FROM hookup.c2b_transactions WHERE created_at >= NOW() - INTERVAL '7 days'";
        BigDecimal sum = jdbc.queryForObject(sql, BigDecimal.class);
        return sum == null ? BigDecimal.ZERO : sum;
    }

    /**
     * Percentage change comparing last 7 days vs previous 7 days.
     * Returns a map with:
     *  - current (BigDecimal)
     *  - previous (BigDecimal)
     *  - percent (double, 2 decimals)
     *  - trend: "increase" | "neutral" | "decrease"
     */
    public Map<String, Object> percentChangeLast7Days() {
        String sqlCurrent = "SELECT SUM(trans_amount) FROM hookup.c2b_transactions WHERE created_at >= NOW() - INTERVAL '7 days'";
        String sqlPrev = "SELECT SUM(trans_amount) FROM hookup.c2b_transactions WHERE created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'";

        BigDecimal current = jdbc.queryForObject(sqlCurrent, BigDecimal.class);
        BigDecimal previous = jdbc.queryForObject(sqlPrev, BigDecimal.class);

        BigDecimal curr = current == null ? BigDecimal.ZERO : current;
        BigDecimal prev = previous == null ? BigDecimal.ZERO : previous;

        double percent;
        String trend;

        if (prev.compareTo(BigDecimal.ZERO) == 0) {
            if (curr.compareTo(BigDecimal.ZERO) == 0) {
                percent = 0.0;
                trend = "neutral";
            } else {
                percent = 100.0;
                trend = "increase";
            }
        } else {
            // percent = ((curr - prev) * 100) / prev
            BigDecimal diff = curr.subtract(prev);
            BigDecimal raw = diff.multiply(BigDecimal.valueOf(100)).divide(prev, 6, BigDecimal.ROUND_HALF_UP);
            percent = raw.doubleValue();
            if (Math.abs(percent) < 0.0001) {
                percent = 0.0;
                trend = "neutral";
            } else if (percent > 0) {
                trend = "increase";
            } else {
                trend = "decrease";
            }
        }

        // round to 2 decimals
        percent = Math.round(percent * 100.0) / 100.0;

        Map<String, Object> out = new HashMap<>();
        out.put("current", curr);
        out.put("previous", prev);
        out.put("percent", percent);
        out.put("trend", trend);
        return out;
    }

    /**
     * A convenient summary endpoint returning totals + change info
     */
    public Map<String, Object> summary() {
        Map<String, Object> m = new HashMap<>();
        m.put("total", totalRevenue());
        m.put("today", revenueToday());
        m.put("last7", revenueLast7Days());
        m.putAll(percentChangeLast7Days());
        return m;
    }
}
