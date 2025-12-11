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
        public String bucketUnit; // "day"
        public Instant start;
        public Instant end;
    }

    /**
     * Compute daily signup growth for the last 7 days (including today).
     * Returns labels (short day + mm/dd), counts per day, and simple stats.
     */
    public GrowthResult computeGrowthLast7Days() {
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);

        // include today and previous 6 days -> 7 days total
        LocalDateTime startLDT = today.minusDays(6).atStartOfDay();
        Instant startInstant = startLDT.atZone(zone).toInstant();
        Instant endInstant = ZonedDateTime.now(zone).toInstant();

        String intervalSql = "'1 day'";

        String sql = String.format(
                "SELECT gs AS bucket_start, COUNT(u.id) AS cnt " +
                        "FROM generate_series(?::timestamp, ?::timestamp, INTERVAL %s) gs " +
                        "LEFT JOIN hookup.users u ON u.created_at >= gs AND u.created_at < (gs + INTERVAL %s) " +
                        "GROUP BY gs ORDER BY gs", intervalSql, intervalSql);

        List<Map<String, Object>> rows = jdbc.queryForList(sql,
                Timestamp.from(startInstant),
                Timestamp.from(endInstant));

        List<Bucket> buckets = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            Timestamp ts = (Timestamp) row.get("bucket_start");
            long cnt = ((Number) row.get("cnt")).longValue();
            Bucket b = new Bucket();
            b.start = ts.toInstant();

            // end is start + 1 day
            b.end = b.start.plus(Duration.ofDays(1));
            b.count = cnt;

            ZonedDateTime z = b.start.atZone(zone);
            String label = z.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH)
                    + " " + String.format("%02d/%02d", z.getMonthValue(), z.getDayOfMonth());
            b.label = label;

            buckets.add(b);
        }

        GrowthResult result = new GrowthResult();
        long max = 0;
        for (Bucket b : buckets) {
            result.labels.add(b.label);
            result.counts.add(b.count);
            if (b.count > max) max = b.count;
        }

        result.bucketUnit = "day";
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

        // Peak performance (highest single bucket)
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
