package com.example.fynder_backend.analytics;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.*;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class AnalyticsService {

    private final JdbcTemplate jdbc;

    public AnalyticsService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static class Bucket {
        public String label;
        public long count;
        public Instant start;
        public Instant end;
    }

    public static class GrowthResult {
        public List<String> labels = new ArrayList<>();
        public List<Long> counts = new ArrayList<>();
        public double totalGrowthPercent;
        public long peakCount;
        public String peakLabel;
        public String bestLabel; // best period label
        public boolean trendUp; // overall up or down
        public String bucketUnit; // "month"
        public Instant start;
        public Instant end;
    }

    /**
     * Compute monthly signup growth for the last 8 months (including current month).
     * Returns labels like "Jan 2025" and counts per month (oldest -> newest).
     */
    public GrowthResult computeGrowthLast8Months() {
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);

        // start at first day of month 7 months ago -> total 8 months including current
        LocalDate firstOfThisMonth = today.withDayOfMonth(1);
        LocalDateTime startLDT = firstOfThisMonth.minusMonths(7).atStartOfDay();
        Instant startInstant = startLDT.atZone(zone).toInstant();
        Instant endInstant = ZonedDateTime.now(zone).toInstant();

        String intervalSql = "'1 month'";

        String sql = String.format(
                "SELECT gs AS bucket_start, COUNT(u.id) AS cnt " +
                        "FROM generate_series(?::timestamp, ?::timestamp, INTERVAL %s) gs " +
                        "LEFT JOIN hookup.users u ON u.created_at >= gs AND u.created_at < (gs + INTERVAL %s) " +
                        "GROUP BY gs ORDER BY gs", intervalSql, intervalSql);

        List<Map<String, Object>> rows = jdbc.queryForList(sql,
                Timestamp.from(startInstant),
                Timestamp.from(endInstant));

        // Build canonical 8-month buckets (oldest -> newest)
        List<Bucket> buckets = new ArrayList<>();
        ZonedDateTime cur = startLDT.atZone(zone);
        for (int i = 0; i < 8; i++) {
            Bucket b = new Bucket();
            b.start = cur.toInstant();
            b.end = cur.plusMonths(1).toInstant();
            ZonedDateTime z = b.start.atZone(zone);
            String label = z.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + z.getYear();
            b.label = label;
            b.count = 0L;
            buckets.add(b);
            cur = cur.plusMonths(1);
        }

        // Map DB rows into these buckets by matching start instant (exact match)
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

        result.bucketUnit = "month";
        result.start = startInstant;
        result.end = endInstant;

        // totalGrowthPercent: compare second half vs first half
        long firstSum = 0, secondSum = 0;
        int mid = buckets.size() / 2;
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

        // Peak month
        long peak = -1;
        String peakLabel = "";
        for (int i = 0; i < buckets.size(); i++) {
            if (buckets.get(i).count > peak) {
                peak = buckets.get(i).count;
                peakLabel = buckets.get(i).label;
            }
        }
        result.peakCount = Math.max(0, peak);
        result.peakLabel = peakLabel;
        result.bestLabel = peakLabel;

        return result;
    }
}
