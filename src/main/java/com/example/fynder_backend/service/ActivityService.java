package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ActivityService {

    private final JdbcTemplate jdbc;

    public ActivityService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static class Activity {
        public Long id;
        public String type;       // e.g. "New user registered", "New match created", "Payment received"
        public String message;    // aggregated/message text
        public Instant time;      // created_at instant
        public String icon;       // emoji/icon hint
        public String status;     // e.g. success, info
        public String priority;   // high/medium/low
    }

    public static class RecentActivitiesResult {
        public List<Activity> activities = new ArrayList<>();
        public Map<String, Object> aggregates = new HashMap<>();
        public String nextCursor; // ISO instant string or null
    }

    /**
     * Fetch recent items from users (is_verified = true), matches (status = 'MATCHED'),
     * and c2b_transactions (processmessage = 'completed').
     *
     * limit: number of rows to fetch per table (we will fetch 'limit' rows from each table then merge)
     * before: optional Instant; if present only rows with created_at < before will be considered (cursor)
     */
    public RecentActivitiesResult getRecentActivities(int limit, Instant before) {
        Timestamp beforeTs = before == null ? null : Timestamp.from(before);

        // USERS: most recent verified users
        String usersSql = beforeTs == null
                ? "SELECT id, created_at, username FROM hookup.users WHERE is_verified = true ORDER BY created_at DESC LIMIT ?"
                : "SELECT id, created_at, username FROM hookup.users WHERE is_verified = true AND created_at < ? ORDER BY created_at DESC LIMIT ?";

        List<Map<String, Object>> users = beforeTs == null
                ? jdbc.queryForList(usersSql, limit)
                : jdbc.queryForList(usersSql, beforeTs, limit);

        List<Activity> userActivities = users.stream().map(r -> {
            Activity a = new Activity();
            a.id = r.get("id") == null ? null : ((Number) r.get("id")).longValue();
            a.time = r.get("created_at") == null ? null : ((Timestamp) r.get("created_at")).toInstant();
            a.type = "New user registered";
            a.message = "1 new user has been verified";
            a.icon = "👤";
            a.status = "success";
            a.priority = "medium";
            return a;
        }).collect(Collectors.toList());

        // MATCHES: status = 'MATCHED'
        String matchesSql = beforeTs == null
                ? "SELECT id, created_at, initiator_id, target_id FROM hookup.matches WHERE status = 'MATCHED' ORDER BY created_at DESC LIMIT ?"
                : "SELECT id, created_at, initiator_id, target_id FROM hookup.matches WHERE status = 'MATCHED' AND created_at < ? ORDER BY created_at DESC LIMIT ?";

        List<Map<String, Object>> matches = beforeTs == null
                ? jdbc.queryForList(matchesSql, limit)
                : jdbc.queryForList(matchesSql, beforeTs, limit);

        List<Activity> matchActivities = matches.stream().map(r -> {
            Activity a = new Activity();
            a.id = r.get("id") == null ? null : ((Number) r.get("id")).longValue();
            a.time = r.get("created_at") == null ? null : ((Timestamp) r.get("created_at")).toInstant();
            a.type = "New match created";
            a.message = "1 match made";
            a.icon = "💞";
            a.status = "success";
            a.priority = "medium";
            return a;
        }).collect(Collectors.toList());

        // C2B TRANSACTIONS: processmessage = 'completed' (use trans_amount column)
        String txSql = beforeTs == null
                ? "SELECT id, created_at, trans_amount, processmessage FROM hookup.c2b_transactions WHERE processmessage = 'completed' ORDER BY created_at DESC LIMIT ?"
                : "SELECT id, created_at, trans_amount, processmessage FROM hookup.c2b_transactions WHERE processmessage = 'completed' AND created_at < ? ORDER BY created_at DESC LIMIT ?";

        List<Map<String, Object>> txs = beforeTs == null
                ? jdbc.queryForList(txSql, limit)
                : jdbc.queryForList(txSql, beforeTs, limit);

        List<Activity> txActivities = txs.stream().map(r -> {
            Activity a = new Activity();
            a.id = r.get("id") == null ? null : ((Number) r.get("id")).longValue();
            a.time = r.get("created_at") == null ? null : ((Timestamp) r.get("created_at")).toInstant();
            Number amtNum = (Number) r.get("trans_amount");
            int amt = amtNum == null ? 0 : amtNum.intValue();
            a.type = "Payment received";
            a.message = amt > 0 ? ("1 transaction completed for amount " + amt) : "1 transaction completed";
            a.icon = "💰";
            a.status = "success";
            a.priority = "high";
            return a;
        }).collect(Collectors.toList());

        // Merge all items and sort by time desc (null time -> last)
        List<Activity> merged = new ArrayList<>();
        merged.addAll(userActivities);
        merged.addAll(matchActivities);
        merged.addAll(txActivities);

        merged.sort((a, b) -> {
            if (a.time == null && b.time == null) return 0;
            if (a.time == null) return 1;
            if (b.time == null) return -1;
            return b.time.compareTo(a.time);
        });

        // Build aggregates for the *2 most recent* per table (per requirement)
        // users agg
        String usersAggSql = "SELECT id, created_at FROM hookup.users WHERE is_verified = true ORDER BY created_at DESC LIMIT 2";
        List<Map<String, Object>> usersAggRows = jdbc.queryForList(usersAggSql);
        long usersCount = usersAggRows.size();

        // matches agg
        String matchesAggSql = "SELECT id, created_at FROM hookup.matches WHERE status = 'MATCHED' ORDER BY created_at DESC LIMIT 2";
        List<Map<String, Object>> matchesAggRows = jdbc.queryForList(matchesAggSql);
        long matchesCount = matchesAggRows.size();

        // transactions agg (count + total trans_amount) using processmessage = 'completed'
        String txAggSql = "SELECT id, created_at, trans_amount, processmessage FROM hookup.c2b_transactions WHERE processmessage = 'completed' ORDER BY created_at DESC LIMIT 2";
        List<Map<String, Object>> txAggRows = jdbc.queryForList(txAggSql);
        long txCount = txAggRows.size();
        int totalAmount = txAggRows.stream()
                .map(r -> r.get("trans_amount"))
                .filter(Objects::nonNull)
                .mapToInt(n -> {
                    if (n instanceof Number) return ((Number) n).intValue();
                    try { return Integer.parseInt(n.toString()); } catch (Exception ex) { return 0; }
                })
                .sum();

        // build aggregates map
        Map<String, Object> aggregates = new HashMap<>();
        if (usersCount > 0) aggregates.put("users", Map.of("count", usersCount, "message", usersCount + " new user has been verified"));
        if (matchesCount > 0) aggregates.put("matches", Map.of("count", matchesCount, "message", matchesCount + " match made"));
        if (txCount > 0) aggregates.put("transactions", Map.of("count", txCount, "totalAmount", totalAmount, "message", txCount + " transaction completed for amount " + totalAmount));

        // Prepare result
        RecentActivitiesResult result = new RecentActivitiesResult();
        result.activities = merged;
        result.aggregates = aggregates;

        // nextCursor: time of the last (oldest) item in merged list, or null if none
        if (!merged.isEmpty()) {
            Instant last = merged.get(merged.size() - 1).time;
            result.nextCursor = last == null ? null : last.toString();
        } else {
            result.nextCursor = null;
        }

        return result;
    }
}
