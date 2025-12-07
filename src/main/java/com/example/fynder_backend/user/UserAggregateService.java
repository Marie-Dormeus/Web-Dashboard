package com.example.fynder_backend.user;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class UserAggregateService {

    private final JdbcTemplate jdbc;
    private static final String UPLOADS_PREFIX = "https://app.fyndr.live/uploads/";

    public UserAggregateService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> findMostRecentUser() {
        String sql = "SELECT * FROM hookup.users ORDER BY created_at DESC LIMIT 1";
        List<Map<String,Object>> rows = jdbc.queryForList(sql);
        if (rows.isEmpty()) return null;
        return normalizeUserRow(rows.get(0));
    }

    public Map<String, Object> findByUsernameOrPhone(String query) {
        String sql = "SELECT * FROM hookup.users WHERE username = ? OR phone_number = ? OR username ILIKE ? OR phone_number ILIKE ? LIMIT 1";
        List<Map<String,Object>> rows = jdbc.queryForList(sql, query, query, "%" + query + "%", "%" + query + "%");
        if (rows.isEmpty()) return null;
        return normalizeUserRow(rows.get(0));
    }

    private Map<String,Object> normalizeUserRow(Map<String,Object> row) {
        Map<String,Object> m = new HashMap<>(row);
        Object p = row.get("profile_image_url");
        m.put("profile_image_url_full", p != null ? UPLOADS_PREFIX + p.toString() : null);
        return m;
    }

    public Map<String,Object> buildAggregateForUser(Long userId) {
        // 1) get user
        String uSql = "SELECT id, username, gender, is_active, has_serious_badge, has_night_pass, created_at, bio, phone_number, profile_image_url, age, is_verified, is_online FROM hookup.users WHERE id = ?";
        List<Map<String,Object>> urows = jdbc.queryForList(uSql, userId);
        if (urows.isEmpty()) return null;
        Map<String,Object> userRow = urows.get(0);

        Map<String,Object> result = new HashMap<>();

        // user map
        Map<String,Object> userMap = new HashMap<>();
        userMap.put("id", userRow.get("id"));
        userMap.put("username", userRow.get("username"));
        userMap.put("gender", userRow.get("gender"));
        userMap.put("is_active", userRow.get("is_active"));
        userMap.put("has_serious_badge", userRow.get("has_serious_badge"));
        userMap.put("has_night_pass", userRow.get("has_night_pass"));
        userMap.put("joined", userRow.get("created_at"));
        userMap.put("bio", userRow.get("bio"));
        userMap.put("phone_number", userRow.get("phone_number"));
        userMap.put("profile_image_url", userRow.get("profile_image_url"));
        userMap.put("profile_image_url_full", userRow.get("profile_image_url") != null ? UPLOADS_PREFIX + userRow.get("profile_image_url") : null);
        userMap.put("age", userRow.get("age"));
        userMap.put("is_verified", userRow.get("is_verified"));
        userMap.put("is_online", userRow.get("is_online"));
        result.put("user", userMap);

        // photos
        String photosSql = "SELECT photo_url FROM hookup.user_photos WHERE user_id = ?";
        List<Map<String,Object>> photoRows = jdbc.queryForList(photosSql, userId);
        List<String> photos = new ArrayList<>();
        for (Map<String,Object> pr : photoRows) {
            Object url = pr.get("photo_url");
            if (url != null) photos.add(UPLOADS_PREFIX + url.toString());
        }
        result.put("photos", photos);

        // matches counts
        String matchesInitiatedSql = "SELECT COUNT(*) FROM hookup.matches WHERE initiator_id = ?";
        Long matchesInitiated = jdbc.queryForObject(matchesInitiatedSql, Long.class, userId);

        String matchesCompletedSql = "SELECT COUNT(*) FROM hookup.matches WHERE (initiator_id = ? OR target_id = ?) AND status = 'MATCHED'";
        Long matchesCompleted = jdbc.queryForObject(matchesCompletedSql, Long.class, userId, userId);

        String matchesCompletedChatUnlockedSql = "SELECT COUNT(*) FROM hookup.matches WHERE (initiator_id = ? OR target_id = ?) AND status = 'MATCHED' AND is_chat_unlocked = true";
        Long matchesCompletedChatUnlocked = jdbc.queryForObject(matchesCompletedChatUnlockedSql, Long.class, userId, userId);

        result.put("matchesInitiated", matchesInitiated);
        result.put("matchesCompleted", matchesCompleted);
        result.put("matchesCompletedChatUnlocked", matchesCompletedChatUnlocked);

        // success rate
        double successRate = 0.0;
        if (matchesInitiated != null && matchesInitiated > 0) {
            successRate = ((double) matchesCompleted / (double) matchesInitiated) * 100.0;
        }
        result.put("successRate", Math.round(successRate));

        // wallet
        try {
            String walletSql = "SELECT actual_coins, pending_commission FROM affiliate.wallet WHERE user_id = ? LIMIT 1";
            Map<String,Object> walletRow = jdbc.queryForMap(walletSql, userId);
            result.put("wallet", Map.of(
                    "actual_coins", walletRow.get("actual_coins"),
                    "pending_commission", walletRow.get("pending_commission")
            ));
        } catch (Exception ex) {
            result.put("wallet", Map.of("actual_coins", 0, "pending_commission", 0));
        }

        // last completed transaction
        try {
            String txnSql = "SELECT amount, currency, created_at FROM hookup.transactions WHERE user_id = ? AND status = 'COMPLETED' ORDER BY created_at DESC LIMIT 1";
            Map<String,Object> txnRow = jdbc.queryForMap(txnSql, userId);
            result.put("lastCompletedTransaction", Map.of(
                    "amount", txnRow.get("amount"),
                    "currency", txnRow.get("currency"),
                    "created_at", txnRow.get("created_at")
            ));
        } catch (Exception ex) {
            result.put("lastCompletedTransaction", null);
        }

        // activities: build clearly attributed items
        List<Map<String,Object>> activities = new ArrayList<>();

        // 1) New matches initiated by this user (initiator)
        String newMatchSql = "SELECT m.target_id, m.created_at, u.username AS target_username FROM hookup.matches m JOIN hookup.users u ON u.id = m.target_id WHERE m.initiator_id = ? AND m.status = 'MATCHED' ORDER BY m.created_at DESC LIMIT 10";
        List<Map<String,Object>> rowsNewMatch = jdbc.queryForList(newMatchSql, userId);
        for (Map<String,Object> r : rowsNewMatch) {
            activities.add(Map.of(
                    "type", "new_match_initiated",
                    "text", "New match initiated with " + r.get("target_username"),
                    "actor", "initiator",
                    "related_username", r.get("target_username"),
                    "time", r.get("created_at")
            ));
        }

        // 2) Match completed (chat unlocked) — both when user is initiator and when user is target
        // 2a) as initiator
        String compChatInitiatorSql = "SELECT m.target_id, m.created_at, u.username AS target_username FROM hookup.matches m JOIN hookup.users u ON u.id = m.target_id WHERE m.initiator_id = ? AND m.status = 'MATCHED' AND m.is_chat_unlocked = true ORDER BY m.created_at DESC LIMIT 10";
        List<Map<String,Object>> rowsCompChatInit = jdbc.queryForList(compChatInitiatorSql, userId);
        for (Map<String,Object> r : rowsCompChatInit) {
            activities.add(Map.of(
                    "type", "match_completed_chat_unlocked",
                    "text", "Match completed with " + r.get("target_username"),
                    "actor", "initiator",
                    "related_username", r.get("target_username"),
                    "time", r.get("created_at")
            ));
        }
        // 2b) as target (other user initiated)
        String compChatTargetSql = "SELECT m.initiator_id, m.created_at, u.username AS initiator_username FROM hookup.matches m JOIN hookup.users u ON u.id = m.initiator_id WHERE m.target_id = ? AND m.status = 'MATCHED' AND m.is_chat_unlocked = true ORDER BY m.created_at DESC LIMIT 10";
        List<Map<String,Object>> rowsCompChatTarget = jdbc.queryForList(compChatTargetSql, userId);
        for (Map<String,Object> r : rowsCompChatTarget) {
            activities.add(Map.of(
                    "type", "match_completed_chat_unlocked",
                    "text", "Match completed with " + r.get("initiator_username"),
                    "actor", "target",
                    "related_username", r.get("initiator_username"),
                    "time", r.get("created_at")
            ));
        }

        // 3) Paid to unlock chat
        // 3a) initiator paid (user is initiator)
        String initiatorPaidSql = "SELECT m.target_id, m.created_at, u.username AS target_username FROM hookup.matches m JOIN hookup.users u ON u.id = m.target_id WHERE m.initiator_id = ? AND m.initiator_paid = true ORDER BY m.created_at DESC LIMIT 10";
        List<Map<String,Object>> rowsInitPaid = jdbc.queryForList(initiatorPaidSql, userId);
        for (Map<String,Object> r : rowsInitPaid) {
            activities.add(Map.of(
                    "type", "paid_unlock",
                    "text", "Paid to unlock chat with " + r.get("target_username"),
                    "actor", "initiator",
                    "related_username", r.get("target_username"),
                    "time", r.get("created_at")
            ));
        }
        // 3b) target paid (user is target)
        String targetPaidSql = "SELECT m.initiator_id, m.created_at, u.username AS initiator_username FROM hookup.matches m JOIN hookup.users u ON u.id = m.initiator_id WHERE m.target_id = ? AND m.target_paid = true ORDER BY m.created_at DESC LIMIT 10";
        List<Map<String,Object>> rowsTargetPaid = jdbc.queryForList(targetPaidSql, userId);
        for (Map<String,Object> r : rowsTargetPaid) {
            // current user (target) paid to unlock chat with the initiator
            activities.add(Map.of(
                    "type", "paid_unlock",
                    "text", "Paid to unlock chat with " + r.get("initiator_username"),
                    "actor", "target",
                    "related_username", r.get("initiator_username"),
                    "time", r.get("created_at")
            ));
        }

        // 4) Boosted — separate initiator/target to show who boosted
        String boostedInitiatorSql = "SELECT m.target_id, m.created_at, u.username AS target_username FROM hookup.matches m JOIN hookup.users u ON u.id = m.target_id WHERE m.initiator_id = ? AND m.is_boosted = true ORDER BY m.created_at DESC LIMIT 10";
        List<Map<String,Object>> rowsBoostInit = jdbc.queryForList(boostedInitiatorSql, userId);
        for (Map<String,Object> r : rowsBoostInit) {
            activities.add(Map.of(
                    "type", "is_boosted",
                    "text", "You used a boost (match with " + r.get("target_username") + ")",
                    "actor", "initiator",
                    "related_username", r.get("target_username"),
                    "time", r.get("created_at")
            ));
        }
        String boostedTargetSql = "SELECT m.initiator_id, m.created_at, u.username AS initiator_username FROM hookup.matches m JOIN hookup.users u ON u.id = m.initiator_id WHERE m.target_id = ? AND m.is_boosted = true ORDER BY m.created_at DESC LIMIT 10";
        List<Map<String,Object>> rowsBoostTarget = jdbc.queryForList(boostedTargetSql, userId);
        for (Map<String,Object> r : rowsBoostTarget) {
            activities.add(Map.of(
                    "type", "is_boosted",
                    "text", r.get("initiator_username") + " used a boost (matched with you)",
                    "actor", "target",
                    "related_username", r.get("initiator_username"),
                    "time", r.get("created_at")
            ));
        }

        // 5) Night pass / serious badge
        if (Boolean.TRUE.equals(userRow.get("has_night_pass"))) {
            activities.add(Map.of(
                    "type", "has_night_pass",
                    "text", "has_night_pass",
                    "actor", "user",
                    "time", userRow.get("created_at")
            ));
        }
        if (Boolean.TRUE.equals(userRow.get("has_serious_badge"))) {
            activities.add(Map.of(
                    "type", "has_serious_badge",
                    "text", "Serious badge activated",
                    "actor", "user",
                    "time", userRow.get("created_at")
            ));
        }

        // 6) wallet coins & pending commission (if any)
        try {
            String walletSql2 = "SELECT actual_coins, pending_commission FROM affiliate.wallet WHERE user_id = ? LIMIT 1";
            Map<String,Object> w = jdbc.queryForMap(walletSql2, userId);
            activities.add(Map.of(
                    "type", "coins",
                    "text", "has " + w.get("actual_coins") + " coins",
                    "actor", "user",
                    "time", new Date()
            ));
            activities.add(Map.of(
                    "type", "pending_commission",
                    "text", "has " + w.get("pending_commission") + " pending commission",
                    "actor", "user",
                    "time", new Date()
            ));
        } catch (Exception ignore){}

        // 7) most recent completed transaction for this user (if any)
        try {
            String txnSql2 = "SELECT amount, currency, created_at FROM hookup.transactions WHERE user_id = ? AND status = 'COMPLETED' ORDER BY created_at DESC LIMIT 1";
            Map<String,Object> txnRow = jdbc.queryForMap(txnSql2, userId);
            activities.add(Map.of(
                    "type", "transaction_completed",
                    "text", "Transaction completed for " + txnRow.get("currency") + " " + txnRow.get("amount"),
                    "actor", "user",
                    "time", txnRow.get("created_at")
            ));
        } catch (Exception ignore){}

        result.put("recentActivities", activities);

        // last successful match (most recent MATCHED where user is initiator OR target) -> return opposite profile
        try {
            String lastMatchSql = "SELECT * FROM hookup.matches WHERE (initiator_id = ? OR target_id = ?) AND status = 'MATCHED' ORDER BY created_at DESC LIMIT 1";
            Map<String,Object> lastMatch = jdbc.queryForMap(lastMatchSql, userId, userId);
            Long initiatorId = ((Number) lastMatch.get("initiator_id")).longValue();
            Long targetId = ((Number) lastMatch.get("target_id")).longValue();
            Long otherId = initiatorId.equals(userId) ? targetId : initiatorId;
            String otherSql = "SELECT id, username, profile_image_url FROM hookup.users WHERE id = ?";
            Map<String,Object> other = jdbc.queryForMap(otherSql, otherId);
            Map<String,Object> lastSuccessful = new HashMap<>();
            lastSuccessful.put("id", other.get("id"));
            lastSuccessful.put("username", other.get("username"));
            lastSuccessful.put("profile_image_url", other.get("profile_image_url"));
            lastSuccessful.put("profile_image_url_full", other.get("profile_image_url") != null ? UPLOADS_PREFIX + other.get("profile_image_url") : null);
            lastSuccessful.put("connected_at", lastMatch.get("created_at"));
            result.put("lastSuccessfulMatch", lastSuccessful);
        } catch (Exception ignore) {
            result.put("lastSuccessfulMatch", null);
        }

        return result;
    }
}
