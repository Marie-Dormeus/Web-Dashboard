package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.*;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class ReportsService {

    private final JdbcTemplate jdbc;

    public ReportsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static class GrowthResult {
        public List<String> labels = new ArrayList<>(); // "Jan 2025"
        public List<Long> counts = new ArrayList<>();   // month counts (oldest -> newest)
        public double totalGrowthPercent;
        public long peakCount;
        public String peakLabel;
        public boolean trendUp;
        public String bucketUnit = "month";
        public Instant start;
        public Instant end;
    }

    public GrowthResult computeSignupGrowthLast8Months() {
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);

        // earliest month start = first day of month 7 months ago (total 8 months including current)
        LocalDate firstOfThisMonth = today.withDayOfMonth(1);
        LocalDateTime startLDT = firstOfThisMonth.minusMonths(7).atStartOfDay();
        Instant startInstant = startLDT.atZone(zone).toInstant();
        Instant endInstant = ZonedDateTime.now(zone).toInstant();

        String sql = "SELECT gs AS bucket_start, COUNT(u.id) AS cnt " +
                "FROM generate_series(?::timestamp, ?::timestamp, INTERVAL '1 month') gs " +
                "LEFT JOIN hookup.users u ON u.created_at >= gs AND u.created_at < (gs + INTERVAL '1 month') " +
                "GROUP BY gs ORDER BY gs";

        List<Map<String, Object>> rows = jdbc.queryForList(sql,
                Timestamp.from(startInstant),
                Timestamp.from(endInstant));

        // Build canonical buckets (oldest -> newest)
        List<Bucket> buckets = new ArrayList<>();
        ZonedDateTime cur = startLDT.atZone(zone);
        for (int i = 0; i < 8; i++) {
            Bucket b = new Bucket();
            b.start = cur.toInstant();
            b.end = cur.plusMonths(1).toInstant();
            String label = cur.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + cur.getYear();
            b.label = label;
            b.count = 0L;
            buckets.add(b);
            cur = cur.plusMonths(1);
        }

        for (Map<String, Object> row : rows) {
            Timestamp ts = (Timestamp) row.get("bucket_start");
            long cnt = ((Number) row.get("cnt")).longValue();
            Instant rowStart = ts.toInstant();
            for (Bucket b : buckets) {
                if (b.start.equals(rowStart)) {
                    b.count = cnt;
                    break;
                }
            }
        }

        GrowthResult result = new GrowthResult();
        long max = 0;
        for (Bucket b : buckets) {
            result.labels.add(b.label);
            result.counts.add(b.count);
            if (b.count > max) max = b.count;
        }

        result.start = startInstant;
        result.end = endInstant;

        // growth percent (second half vs first half)
        int mid = buckets.size() / 2;
        long firstSum = 0, secondSum = 0;
        for (int i = 0; i < buckets.size(); i++) {
            if (i < mid) firstSum += buckets.get(i).count;
            else secondSum += buckets.get(i).count;
        }
        double growthPct;
        if (firstSum == 0) {
            growthPct = (secondSum == 0) ? 0.0 : 100.0;
        } else {
            growthPct = ((double)(secondSum - firstSum) / (double) firstSum) * 100.0;
        }
        result.totalGrowthPercent = Math.round(growthPct * 100.0) / 100.0;
        result.trendUp = result.totalGrowthPercent >= 0;
        result.peakCount = max;
        result.peakLabel = buckets.stream().max(Comparator.comparingLong(b -> b.count)).map(b -> b.label).orElse("");

        return result;
    }

    public static class SpendPerPersonResult {
        public List<String> labels = new ArrayList<>(); // months
        public List<Double> averages = new ArrayList<>(); // avg spend per unique paying user
        public List<Double> totals = new ArrayList<>(); // total spend month
        public List<Long> uniqueUserCount = new ArrayList<>(); // unique users with completed txns that month
        public Instant start;
        public Instant end;
        public String bucketUnit = "month";
    }

    public SpendPerPersonResult computeAverageSpendPerPersonLast8Months() {
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);
        LocalDate firstOfThisMonth = today.withDayOfMonth(1);
        LocalDateTime startLDT = firstOfThisMonth.minusMonths(7).atStartOfDay();
        Instant startInstant = startLDT.atZone(zone).toInstant();
        Instant endInstant = ZonedDateTime.now(zone).toInstant();

        String sql = "SELECT gs AS bucket_start, " +
                "COALESCE(SUM(t.amount),0) AS total_amount, " +
                "COALESCE(COUNT(DISTINCT t.user_id),0) AS unique_users " +
                "FROM generate_series(?::timestamp, ?::timestamp, INTERVAL '1 month') gs " +
                "LEFT JOIN hookup.transactions t ON t.created_at >= gs AND t.created_at < (gs + INTERVAL '1 month') AND t.status = 'COMPLETED' " +
                "GROUP BY gs ORDER BY gs";

        List<Map<String, Object>> rows = jdbc.queryForList(sql,
                Timestamp.from(startInstant),
                Timestamp.from(endInstant));

        // Build canonical 8-month buckets
        List<Bucket> buckets = new ArrayList<>();
        ZonedDateTime cur = startLDT.atZone(zone);
        for (int i = 0; i < 8; i++) {
            Bucket b = new Bucket();
            b.start = cur.toInstant();
            b.end = cur.plusMonths(1).toInstant();
            b.label = cur.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + cur.getYear();
            b.totalAmount = 0.0;
            b.uniqueUsers = 0L;
            buckets.add(b);
            cur = cur.plusMonths(1);
        }

        for (Map<String, Object> row : rows) {
            Timestamp ts = (Timestamp) row.get("bucket_start");
            Instant rowStart = ts.toInstant();
            double total = ((Number) row.get("total_amount")).doubleValue();
            long unique = ((Number) row.get("unique_users")).longValue();
            for (Bucket b : buckets) {
                if (b.start.equals(rowStart)) {
                    b.totalAmount = total;
                    b.uniqueUsers = unique;
                    break;
                }
            }
        }

        SpendPerPersonResult res = new SpendPerPersonResult();
        res.start = startInstant;
        res.end = endInstant;
        for (Bucket b : buckets) {
            res.labels.add(b.label);
            res.totals.add(Math.round(b.totalAmount * 100.0) / 100.0);
            res.uniqueUserCount.add(b.uniqueUsers);
            double avg = (b.uniqueUsers > 0) ? (b.totalAmount / b.uniqueUsers) : 0.0;
            res.averages.add(Math.round(avg * 100.0) / 100.0);
        }
        return res;
    }

    public static class GenderReportResult {
        public List<String> genders = new ArrayList<>();
        public List<Long> usersCount = new ArrayList<>();
        public List<Double> totalSpend = new ArrayList<>();
        public List<Double> avgSpendPerUser = new ArrayList<>();
    }

    public GenderReportResult computeGenderReport() {
        // counts users by gender and sums completed transactions per gender
        String sql = "SELECT COALESCE(u.gender, 'unknown') AS gender, " +
                "COUNT(DISTINCT u.id) AS users_count, " +
                "COALESCE(SUM(t.amount),0) AS total_spend " +
                "FROM hookup.users u " +
                "LEFT JOIN hookup.transactions t ON t.user_id = u.id AND t.status = 'COMPLETED' " +
                "GROUP BY COALESCE(u.gender, 'unknown') " +
                "ORDER BY gender";

        List<Map<String, Object>> rows = jdbc.queryForList(sql);

        GenderReportResult res = new GenderReportResult();
        for (Map<String, Object> row : rows) {
            String g = (String) row.get("gender");
            long uc = ((Number) row.get("users_count")).longValue();
            double ts = ((Number) row.get("total_spend")).doubleValue();
            res.genders.add(g);
            res.usersCount.add(uc);
            res.totalSpend.add(Math.round(ts * 100.0) / 100.0);
            double avg = (uc > 0) ? ts / uc : 0.0;
            res.avgSpendPerUser.add(Math.round(avg * 100.0) / 100.0);
        }
        return res;
    }

    public static class AgeBracketResult {
        public List<String> brackets = new ArrayList<>();
        public List<Long> usersCount = new ArrayList<>();
        public List<Double> totalSpend = new ArrayList<>();
        public List<Double> avgSpendPerUser = new ArrayList<>();
    }

    public AgeBracketResult computeAgeBracketSpend() {
        // Define age brackets: <18, 18-24, 25-34, 35-44, 45-54, 55+
        String sql = "SELECT bracket, COUNT(DISTINCT u.id) AS users_count, COALESCE(SUM(t.amount),0) AS total_spend " +
                "FROM (" +
                "  SELECT id, age, CASE " +
                "    WHEN age < 18 THEN '<18' " +
                "    WHEN age BETWEEN 18 AND 24 THEN '18-24' " +
                "    WHEN age BETWEEN 25 AND 34 THEN '25-34' " +
                "    WHEN age BETWEEN 35 AND 44 THEN '35-44' " +
                "    WHEN age BETWEEN 45 AND 54 THEN '45-54' " +
                "    ELSE '55+' END AS bracket " +
                "  FROM hookup.users" +
                ") u " +
                "LEFT JOIN hookup.transactions t ON t.user_id = u.id AND t.status = 'COMPLETED' " +
                "GROUP BY bracket ORDER BY " +
                "  CASE bracket WHEN '<18' THEN 1 WHEN '18-24' THEN 2 WHEN '25-34' THEN 3 WHEN '35-44' THEN 4 WHEN '45-54' THEN 5 ELSE 6 END";

        List<Map<String, Object>> rows = jdbc.queryForList(sql);

        AgeBracketResult res = new AgeBracketResult();
        for (Map<String, Object> row : rows) {
            String bracket = (String) row.get("bracket");
            long uc = ((Number) row.get("users_count")).longValue();
            double ts = ((Number) row.get("total_spend")).doubleValue();
            res.brackets.add(bracket);
            res.usersCount.add(uc);
            res.totalSpend.add(Math.round(ts * 100.0) / 100.0);
            double avg = (uc > 0) ? ts / uc : 0.0;
            res.avgSpendPerUser.add(Math.round(avg * 100.0) / 100.0);
        }
        return res;
    }

    // internal helper bucket
    private static class Bucket {
        public Instant start;
        public Instant end;
        public String label;
        public long count;
        public double totalAmount;
        public long uniqueUsers;
    }
}
