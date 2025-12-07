package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.*;
import java.util.*;

@Service
public class FinanceAnalyticsService {

    private final JdbcTemplate jdbc;

    public FinanceAnalyticsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static class TransactionStats {
        public long totalCount;
        public long completedCount;
    }

    /**
     * Parse filter into start (inclusive) and end (exclusive) instants using server default zone.
     * Filters supported:
     * Today, Yesterday, Last 3 days, Last 7 days, Last 14 days, Last 30 days, Last 60 days,
     * Last 3 months, Last 6 months, Last 12 months
     *
     * "Last N days" include today (for Last 7 days we include today and 6 previous days).
     */
    private Instant[] computeRange(String filter) {
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);
        ZonedDateTime nowZdt = ZonedDateTime.now(zone);
        Instant endInstant = nowZdt.toInstant();
        ZonedDateTime startZdt;

        switch (filter == null ? "" : filter.trim()) {
            case "Today":
                startZdt = today.atStartOfDay(zone);
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            case "Yesterday":
                startZdt = today.minusDays(1).atStartOfDay(zone);
                // end is start of today
                endInstant = today.atStartOfDay(zone).toInstant();
                break;
            case "Last 3 days":
                startZdt = today.minusDays(2).atStartOfDay(zone); // include today + 2 prior days
                break;
            case "Last 7 days":
                startZdt = today.minusDays(6).atStartOfDay(zone);
                break;
            case "Last 14 days":
            case "Last 14 days ": // accept trailing space variant
                startZdt = today.minusDays(13).atStartOfDay(zone);
                break;
            case "Last 30 days":
                startZdt = today.minusDays(29).atStartOfDay(zone);
                break;
            case "Last 60 days":
                startZdt = today.minusDays(59).atStartOfDay(zone);
                break;
            case "Last 3 months":
                startZdt = today.minusMonths(3).atStartOfDay(zone);
                break;
            case "Last 6 months":
                startZdt = today.minusMonths(6).atStartOfDay(zone);
                break;
            case "Last 12 months":
                startZdt = today.minusMonths(12).atStartOfDay(zone);
                break;
            default:
                // default to Last 7 days
                startZdt = today.minusDays(6).atStartOfDay(zone);
                break;
        }

        Instant startInstant = startZdt.toInstant();
        return new Instant[]{ startInstant, endInstant };
    }

    /**
     * Sum trans_amount in hookup.c2b_transactions in the given filter range.
     */
    public java.math.BigDecimal getC2bTotal(String filter) {
        Instant[] range = computeRange(filter);
        Timestamp start = Timestamp.from(range[0]);
        Timestamp end = Timestamp.from(range[1]);

        String sql = "SELECT COALESCE(SUM(trans_amount), 0) AS total FROM hookup.c2b_transactions " +
                "WHERE created_at >= ? AND created_at < ?";

        java.math.BigDecimal total = jdbc.queryForObject(sql, new Object[]{start, end}, java.math.BigDecimal.class);
        return total == null ? java.math.BigDecimal.ZERO : total;
    }

    /**
     * Get transaction stats (total and completed) within the filter range.
     */
    public TransactionStats getTransactionStats(String filter) {
        Instant[] range = computeRange(filter);
        Timestamp start = Timestamp.from(range[0]);
        Timestamp end = Timestamp.from(range[1]);

        String totalSql = "SELECT COUNT(*) FROM hookup.transactions WHERE created_at >= ? AND created_at < ?";
        String completedSql = "SELECT COUNT(*) FROM hookup.transactions WHERE created_at >= ? AND created_at < ? AND status = 'COMPLETED'";

        Long totalCount = jdbc.queryForObject(totalSql, new Object[]{start, end}, Long.class);
        Long completedCount = jdbc.queryForObject(completedSql, new Object[]{start, end}, Long.class);

        TransactionStats s = new TransactionStats();
        s.totalCount = totalCount == null ? 0L : totalCount;
        s.completedCount = completedCount == null ? 0L : completedCount;
        return s;
    }

    /**
     * Retrieve list of completed transactions in range joined with users table (username, phone_number).
     * Returns list of maps with keys:
     * tran_bill_ref, payment_method, created_at (Timestamp), amount (BigDecimal), phone_number, username
     */
    public List<Map<String, Object>> getCompletedTransactions(String filter, int limit) {
        Instant[] range = computeRange(filter);
        Timestamp start = Timestamp.from(range[0]);
        Timestamp end = Timestamp.from(range[1]);

        String sql = "SELECT t.tran_bill_ref, t.payment_method, t.created_at, t.amount, u.phone_number, u.username " +
                "FROM hookup.transactions t " +
                "LEFT JOIN hookup.users u ON t.user_id = u.id " +
                "WHERE t.created_at >= ? AND t.created_at < ? AND t.status = 'COMPLETED' " +
                "ORDER BY t.created_at DESC " +
                "LIMIT ?";

        List<Map<String, Object>> rows = jdbc.queryForList(sql, start, end, limit);
        // return as-is; controller will send JSON
        return rows;
    }
}
