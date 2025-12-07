package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class WalletService {

    private final JdbcTemplate jdbc;

    public WalletService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Sum all actual_coins across affiliate.wallet
     */
    public long totalActualCoins() {
        String sql = "SELECT COALESCE(SUM(actual_coins), 0) FROM affiliate.wallet";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Sum all pending_commission across affiliate.wallet
     */
    public long totalPendingCoins() {
        String sql = "SELECT COALESCE(SUM(pending_commission), 0) FROM affiliate.wallet";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Sum actual_coins for rows updated in the last 7 days
     */
    public long actualCoinsLast7Days() {
        String sql = "SELECT COALESCE(SUM(actual_coins), 0) FROM affiliate.wallet WHERE updated_at >= NOW() - INTERVAL '7 days'";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Sum pending_commission for rows updated in the last 7 days
     */
    public long pendingCoinsLast7Days() {
        String sql = "SELECT COALESCE(SUM(pending_commission), 0) FROM affiliate.wallet WHERE updated_at >= NOW() - INTERVAL '7 days'";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Sum actual_coins for rows in the previous 7 day window (7-14 days ago)
     */
    public long actualCoinsPrev7Days() {
        String sql = "SELECT COALESCE(SUM(actual_coins), 0) FROM affiliate.wallet " +
                "WHERE updated_at >= NOW() - INTERVAL '14 days' AND updated_at < NOW() - INTERVAL '7 days'";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Sum pending_commission for rows in the previous 7 day window (7-14 days ago)
     */
    public long pendingCoinsPrev7Days() {
        String sql = "SELECT COALESCE(SUM(pending_commission), 0) FROM affiliate.wallet " +
                "WHERE updated_at >= NOW() - INTERVAL '14 days' AND updated_at < NOW() - INTERVAL '7 days'";
        Long c = jdbc.queryForObject(sql, Long.class);
        return c == null ? 0L : c;
    }

    /**
     * Build a summary for both actual and pending:
     * - totalActual, totalPending
     * - lastWeekActual, lastWeekPending
     * - prevWeekActual, prevWeekPending
     * - percentActual, percentPending (double rounded to 2 decimals)
     * - trendActual, trendPending: "increase" | "neutral" | "decrease"
     */
    public Map<String, Object> summary() {
        long totalActual = totalActualCoins();
        long totalPending = totalPendingCoins();

        long lastActual = actualCoinsLast7Days();
        long prevActual = actualCoinsPrev7Days();

        long lastPending = pendingCoinsLast7Days();
        long prevPending = pendingCoinsPrev7Days();

        double percentActual;
        String trendActual;

        if (prevActual == 0) {
            if (lastActual == 0) {
                percentActual = 0.0;
                trendActual = "neutral";
            } else {
                percentActual = 100.0;
                trendActual = "increase";
            }
        } else {
            percentActual = ((lastActual - prevActual) * 100.0) / prevActual;
            if (Math.abs(percentActual) < 0.0001) {
                percentActual = 0.0;
                trendActual = "neutral";
            } else if (percentActual > 0) {
                trendActual = "increase";
            } else {
                trendActual = "decrease";
            }
        }

        double percentPending;
        String trendPending;

        if (prevPending == 0) {
            if (lastPending == 0) {
                percentPending = 0.0;
                trendPending = "neutral";
            } else {
                percentPending = 100.0;
                trendPending = "increase";
            }
        } else {
            percentPending = ((lastPending - prevPending) * 100.0) / prevPending;
            if (Math.abs(percentPending) < 0.0001) {
                percentPending = 0.0;
                trendPending = "neutral";
            } else if (percentPending > 0) {
                trendPending = "increase";
            } else {
                trendPending = "decrease";
            }
        }

        // round to 2 decimals
        percentActual = Math.round(percentActual * 100.0) / 100.0;
        percentPending = Math.round(percentPending * 100.0) / 100.0;

        Map<String, Object> out = new HashMap<>();
        out.put("totalActual", totalActual);
        out.put("totalPending", totalPending);
        out.put("lastWeekActual", lastActual);
        out.put("prevWeekActual", prevActual);
        out.put("lastWeekPending", lastPending);
        out.put("prevWeekPending", prevPending);
        out.put("percentActual", percentActual);
        out.put("percentPending", percentPending);
        out.put("trendActual", trendActual);
        out.put("trendPending", trendPending);
        return out;
    }
}
