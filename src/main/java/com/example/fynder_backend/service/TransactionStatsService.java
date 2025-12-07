package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class TransactionStatsService {

    private final JdbcTemplate jdbc;

    public TransactionStatsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Returns withdrawal transactions (recent first). Limit optional.
     */
    public List<Map<String, Object>> listWithdrawals(int limit) {
        String sql = "SELECT * FROM affiliate.transactions WHERE transaction_type = 'WITHDRAWAL' ORDER BY created_at DESC";
        if (limit > 0) {
            sql = sql + " LIMIT " + limit;
        }
        return jdbc.queryForList(sql);
    }

    /**
     * Sum of withdrawals overall (all time)
     */
    public long totalWithdrawalsSum() {
        String sql = "SELECT COALESCE(SUM(amount), 0) FROM affiliate.transactions WHERE transaction_type = 'WITHDRAWAL'";
        Long sum = jdbc.queryForObject(sql, Long.class);
        return sum == null ? 0L : sum;
    }

    /**
     * Sum of withdrawals within an interval relative to now (Postgres INTERVAL supported).
     * Example: last 7 days: created_at >= NOW() - INTERVAL '7 days'
     */
    private long sumWithdrawalsSinceInterval(String intervalExpression) {
        String sql = "SELECT COALESCE(SUM(amount), 0) FROM affiliate.transactions WHERE transaction_type = 'WITHDRAWAL' AND created_at >= NOW() - INTERVAL '" + intervalExpression + "'";
        Long sum = jdbc.queryForObject(sql, Long.class);
        return sum == null ? 0L : sum;
    }

    /**
     * Compute weekly growth comparing last 7 days vs previous 7 days (sums).
     * Returns map:
     *  - currentSum
     *  - previousSum
     *  - percent (rounded to 2 decimals)
     *  - trend: "increase" | "neutral" | "decrease"
     */
    public Map<String, Object> withdrawalsWeeklyGrowth() {
        String sqlCurrent = "SELECT COALESCE(SUM(amount),0) FROM affiliate.transactions WHERE transaction_type = 'WITHDRAWAL' AND created_at >= NOW() - INTERVAL '7 days'";
        String sqlPrev = "SELECT COALESCE(SUM(amount),0) FROM affiliate.transactions WHERE transaction_type = 'WITHDRAWAL' AND created_at >= NOW() - INTERVAL '14 days' AND created_at < NOW() - INTERVAL '7 days'";

        Long current = jdbc.queryForObject(sqlCurrent, Long.class);
        Long previous = jdbc.queryForObject(sqlPrev, Long.class);

        long currSum = current == null ? 0L : current;
        long prevSum = previous == null ? 0L : previous;

        double percent;
        String trend;
        if (prevSum == 0) {
            if (currSum == 0) {
                percent = 0.0;
                trend = "neutral";
            } else {
                percent = 100.0;
                trend = "increase";
            }
        } else {
            percent = ((currSum - prevSum) * 100.0) / prevSum;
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
        out.put("currentSum", currSum);
        out.put("previousSum", prevSum);
        out.put("percent", percent);
        out.put("trend", trend);
        return out;
    }

    /**
     * Combined summary endpoint to return totals + weekly growth.
     */
    public Map<String, Object> withdrawalsSummary(int listLimit) {
        Map<String, Object> m = new HashMap<>();
        m.put("totalSum", totalWithdrawalsSum());
        m.putAll(withdrawalsWeeklyGrowth());
        m.put("recentList", listWithdrawals(listLimit));
        return m;
    }
}
