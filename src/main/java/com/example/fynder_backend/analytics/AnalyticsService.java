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
        public String bestLabel; // Best day / hour label depending on filter
        public boolean trendUp; // overall up or down
        public String bucketUnit; // "3.5h", "day", "week", "month"
        public Instant start;
        public Instant end;
    }

    /**
     * Main entry: compute bucketed counts and stats for a filter string.
     * filter should match exactly the frontend select labels (e.g. "Today", "Last 7 Days", etc)
     */
    public GrowthResult computeGrowth(String filter) {
        // determine start & end instants (server timezone) and bucket interval
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);
        Instant endInstant = Instant.now();

        LocalDateTime startLDT;
        String intervalSql; // interval for generate_series
        String bucketUnit;

        switch (filter) {
            case "Today":
                startLDT = today.atStartOfDay();
                intervalSql = "'3.5 hours'";
                bucketUnit = "3.5h";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            case "Yesterday":
                startLDT = today.minusDays(1).atStartOfDay();
                intervalSql = "'3.5 hours'";
                bucketUnit = "3.5h";
                endInstant = today.atStartOfDay(zone).toInstant();
                break;
            case "Last 7 Days":
                startLDT = today.minusDays(6).atStartOfDay(); // include today -> 7 days
                intervalSql = "'1 day'";
                bucketUnit = "day";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            case "Last 14 days ":
            case "Last 14 days":
                startLDT = today.minusDays(13).atStartOfDay();
                intervalSql = "'1 day'";
                bucketUnit = "day";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            case "Last 30 Days":
                startLDT = today.minusDays(29).atStartOfDay();
                intervalSql = "'1 week'";
                bucketUnit = "week";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            case "Last 60 Days":
                startLDT = today.minusDays(59).atStartOfDay();
                intervalSql = "'1 week'";
                bucketUnit = "week";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            case "Last 90 Days":
                startLDT = today.minusDays(89).atStartOfDay();
                intervalSql = "'1 week'";
                bucketUnit = "week";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            case "Last 6 Months":
                startLDT = today.minusMonths(6).atStartOfDay();
                intervalSql = "'1 month'";
                bucketUnit = "month";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            case "Last Year":
                startLDT = today.minusYears(1).atStartOfDay();
                intervalSql = "'1 month'";
                bucketUnit = "month";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
            default:
                // default to last 7 days
                startLDT = today.minusDays(6).atStartOfDay();
                intervalSql = "'1 day'";
                bucketUnit = "day";
                endInstant = ZonedDateTime.now(zone).toInstant();
                break;
        }

        Instant startInstant = startLDT.atZone(zone).toInstant();

        // Build SQL: generate series of buckets and left join users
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

            // compute end using ZonedDateTime arithmetic (avoid Instant + Period)
            if ("3.5h".equals(bucketUnit)) {
                b.end = b.start.plus(Duration.ofMinutes((long) (3.5 * 60)));
            } else if ("day".equals(bucketUnit)) {
                b.end = b.start.plus(Duration.ofDays(1));
            } else if ("week".equals(bucketUnit)) {
                b.end = b.start.plus(Duration.ofDays(7));
            } else if ("month".equals(bucketUnit)) {
                ZonedDateTime z = b.start.atZone(zone).plusMonths(1);
                b.end = z.toInstant();
            } else {
                b.end = b.start;
            }

            b.count = cnt;

            // create label
            String label;
            if ("3.5h".equals(bucketUnit)) {
                ZonedDateTime z = b.start.atZone(zone);
                label = String.format("%02d:%02d", z.getHour(), z.getMinute());
            } else if ("day".equals(bucketUnit)) {
                ZonedDateTime z = b.start.atZone(zone);
                label = z.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            } else if ("week".equals(bucketUnit)) {
                ZonedDateTime z = b.start.atZone(zone);
                label = z.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " +
                        String.format("%02d/%02d", z.getMonthValue(), z.getDayOfMonth());
            } else { // month
                ZonedDateTime z = b.start.atZone(zone);
                label = z.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + z.getYear();
            }
            b.label = label;
            buckets.add(b);
        }

        // Build GrowthResult
        GrowthResult result = new GrowthResult();
        long max = 0;
        for (Bucket b : buckets) {
            result.labels.add(b.label);
            result.counts.add(b.count);
            if (b.count > max) max = b.count;
        }
        result.bucketUnit = bucketUnit;
        result.start = startInstant;
        result.end = endInstant;

        // totalGrowthPercent: compare second half vs first half (if enough buckets)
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
        result.totalGrowthPercent = Math.round(growthPct * 100.0) / 100.0; // 2 decimals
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

        // Best day (if multi-day) or best hour (if single day)
        result.bestLabel = peakLabel;

        return result;
    }
}
