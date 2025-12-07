package com.example.fynder_backend.dating;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class DatingUserService {

    private final JdbcTemplate jdbc;

    public DatingUserService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * listUsers supports:
     * - search by username or phone (ILIKE) -> fast if you have indexes on username and phone_number
     * - recent=true -> order by created_at desc
     */
    public List<Map<String, Object>> listUsers(String search, boolean recent, int limit) {
        if (search != null && !search.trim().isEmpty()) {
            String q = "%" + search.trim() + "%";
            String sql = "SELECT id, username, phone_number, profile_image_url, age, gender, bio, latitude, longitude, has_night_pass, has_serious_badge, serious_badge_expires_at, night_pass_expires_at " +
                    "FROM hookup.users WHERE username ILIKE ? OR phone_number ILIKE ? ORDER BY updated_at DESC LIMIT ?";
            return jdbc.queryForList(sql, q, q, limit);
        } else if (recent) {
            String sql = "SELECT id, username, phone_number, profile_image_url, age, gender, bio, latitude, longitude, has_night_pass, has_serious_badge, serious_badge_expires_at, night_pass_expires_at " +
                    "FROM hookup.users ORDER BY created_at DESC LIMIT ?";
            return jdbc.queryForList(sql, limit);
        } else {
            String sql = "SELECT id, username, phone_number, profile_image_url, age, gender, bio, latitude, longitude, has_night_pass, has_serious_badge, serious_badge_expires_at, night_pass_expires_at " +
                    "FROM hookup.users ORDER BY updated_at DESC LIMIT ?";
            return jdbc.queryForList(sql, limit);
        }
    }

    public Map<String, Object> getUser(long id) {
        String sql = "SELECT id, username, phone_number, profile_image_url, age, gender, bio, latitude, longitude, has_night_pass, has_serious_badge, serious_badge_expires_at, night_pass_expires_at FROM hookup.users WHERE id = ?";
        List<Map<String,Object>> rows = jdbc.queryForList(sql, id);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public List<Map<String, Object>> getPhotos(long userId) {
        String sql = "SELECT photo_url FROM hookup.user_photos WHERE user_id = ? ORDER BY photo_url";
        return jdbc.queryForList(sql, userId);
    }

    /**
     * Stats:
     * - matchesInitiated: count rows where initiator_id = userId
     * - matchesCompleted: count rows where initiator_id = userId AND status = 'MATCHED'
     * - successRate = (completed / initiated) * 100 rounded to integer
     */
    public Map<String, Object> getMatchStats(long userId) {
        String sqlInitiated = "SELECT COUNT(*) FROM hookup.matches WHERE initiator_id = ?";
        String sqlCompleted = "SELECT COUNT(*) FROM hookup.matches WHERE initiator_id = ? AND status = 'MATCHED'";

        Integer initiated = jdbc.queryForObject(sqlInitiated, Integer.class, userId);
        Integer completed = jdbc.queryForObject(sqlCompleted, Integer.class, userId);

        int init = initiated == null ? 0 : initiated;
        int comp = completed == null ? 0 : completed;
        int rate = init == 0 ? (comp == 0 ? 0 : 100) : (int) Math.round((comp * 100.0) / init);

        Map<String, Object> res = new HashMap<>();
        res.put("matchesInitiated", init);
        res.put("matchesCompleted", comp);
        res.put("successRate", rate);
        return res;
    }

    public List<Map<String, Object>> getTransactions(long userId) {
        String sql = "SELECT id, amount, currency, status, tran_ref, mpesa_transaction_code, created_at FROM hookup.transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50";
        return jdbc.queryForList(sql, userId);
    }

    /**
     * Get matches initiated by user -> for each match include target user info (username, phone, profile_image_url)
     * returns list of rows: {match_id, target_id, target_username, target_phone, target_profile_image_url, status, created_at}
     */
    public List<Map<String, Object>> getMatchesInitiatedBy(long userId) {
        String sql = "SELECT m.id as match_id, m.target_id, m.status, m.created_at, u.username as target_username, u.phone_number as target_phone, u.profile_image_url as target_profile_image_url " +
                "FROM hookup.matches m " +
                "LEFT JOIN hookup.users u ON u.id = m.target_id " +
                "WHERE m.initiator_id = ? ORDER BY m.created_at DESC LIMIT 100";
        return jdbc.queryForList(sql, userId);
    }

    // add this method to DatingUserService (com.example.fynder_backend.dating)
    public Map<String, Object> getWalletByUserId(long userId) {
        String sql = "SELECT id, actual_coins, pending_commission, last_txn_id, created_at, updated_at " +
                "FROM affiliate.wallet WHERE user_id = ?";
        List<Map<String, Object>> rows = jdbc.queryForList(sql, userId);
        if (rows.isEmpty()) {
            return null;
        }
        Map<String, Object> row = rows.get(0);
        // ensure numeric fields are not null
        Map<String, Object> result = new HashMap<>();
        result.put("id", row.get("id"));
        result.put("actual_coins", row.get("actual_coins") != null ? row.get("actual_coins") : 0);
        result.put("pending_commission", row.get("pending_commission") != null ? row.get("pending_commission") : 0);
        result.put("last_txn_id", row.get("last_txn_id"));
        result.put("created_at", row.get("created_at"));
        result.put("updated_at", row.get("updated_at"));
        return result;
    }

}
