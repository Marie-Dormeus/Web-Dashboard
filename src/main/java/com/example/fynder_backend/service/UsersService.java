package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.*;
import java.util.*;

@Service
public class UsersService {

    private final JdbcTemplate jdbc;

    private static final String UPLOADS_BASE = "https://app.fyndr.live/uploads/";

    public static class UserRow {
        public Long id;
        public String phoneNumber;   // replaced email with phoneNumber
        public String username;
        public Boolean isActive;
        public Instant createdAt;
        public int matches;

        // new:
        public String profileImageUrl; // value from DB (likely a filename)
        public String gender;          // e.g. "male", "female", "other"

        // verified field added
        public Boolean isVerified;
    }

    // DTO for photo returned by the service
    public static class PhotoRow {
        public String photoUrl; // stored value from DB
        public String fullUrl;  // UPLOADS_BASE + photoUrl

        public PhotoRow() {}

        public PhotoRow(String photoUrl, String fullUrl) {
            this.photoUrl = photoUrl;
            this.fullUrl = fullUrl;
        }
    }

    public static class UsersResult {
        public List<UserRow> users = new ArrayList<>();
        public long totalCount;
        public int limit;
        public int offset;
    }

    public UsersService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static class WhereSpec {
        String sql;
        List<Object> params;
    }

    private WhereSpec buildWhere(String filter) {
        String where = "1=1";
        List<Object> params = new ArrayList<>();

        if (filter == null || filter.isBlank() || filter.equalsIgnoreCase("recent")) {
            WhereSpec s = new WhereSpec();
            s.sql = "1=1";
            s.params = params;
            return s;
        }

        switch (filter.toLowerCase()) {
            case "today": {
                where = "u.created_at >= date_trunc('day', now())";
                break;
            }
            case "yesterday": {
                where = "u.created_at >= (date_trunc('day', now()) - interval '1 day') AND u.created_at < date_trunc('day', now())";
                break;
            }
            case "last_7_days": {
                where = "u.created_at >= (now() - interval '7 days')";
                break;
            }
            case "this_week": {
                where = "u.created_at >= date_trunc('week', now())";
                break;
            }
            case "this_month": {
                where = "u.created_at >= date_trunc('month', now())";
                break;
            }
            case "active_recent": {
                where = "u.is_online = true";
                break;
            }
            case "verified": {
                where = "u.is_verified = true";
                break;
            }
            case "all": {
                where = "1=1";
                break;
            }
            default: {
                where = "1=1";
            }
        }

        WhereSpec s = new WhereSpec();
        s.sql = where;
        s.params = params;
        return s;
    }

    /**
     * Get paged users with matches count
     *
     * @param filter  filter name (see buildWhere)
     * @param limit   how many rows to return (default 15 in caller)
     * @param offset  offset for pagination
     */
    public UsersResult getUsers(String filter, int limit, int offset) {
        if (limit <= 0) limit = 15;
        if (offset < 0) offset = 0;

        WhereSpec where = buildWhere(filter);

        // select with per-row subquery to count matches (MATCHED)
        // include profile_image_url, gender and is_verified
        String sql = "SELECT u.id, u.phone_number, u.username, u.is_active, u.created_at, u.profile_image_url, u.gender, u.is_verified, " +
                "(SELECT COALESCE(COUNT(*),0) FROM hookup.matches m WHERE (m.initiator_id = u.id OR m.target_id = u.id) AND m.status = 'MATCHED') AS matches_count " +
                "FROM hookup.users u " +
                "WHERE " + where.sql + " " +
                "ORDER BY u.created_at DESC " +
                "LIMIT ? OFFSET ?";

        // Build params array: where params (if any) then limit, offset
        List<Object> params = new ArrayList<>();
        if (where.params != null) params.addAll(where.params);
        params.add(limit);
        params.add(offset);

        List<Map<String, Object>> rows = jdbc.queryForList(sql, params.toArray());

        UsersResult res = new UsersResult();
        res.limit = limit;
        res.offset = offset;

        for (Map<String, Object> r : rows) {
            UsersService.UserRow ur = new UsersService.UserRow();
            Object idObj = r.get("id");
            ur.id = idObj == null ? null : ((Number) idObj).longValue();

            Object phoneObj = r.get("phone_number");
            ur.phoneNumber = phoneObj == null ? null : phoneObj.toString();

            ur.username = r.get("username") == null ? null : r.get("username").toString();
            Object activeObj = r.get("is_active");
            ur.isActive = activeObj == null ? null : Boolean.valueOf(activeObj.toString());
            Object created = r.get("created_at");
            if (created instanceof java.sql.Timestamp) {
                ur.createdAt = ((java.sql.Timestamp) created).toInstant();
            } else if (created instanceof java.util.Date) {
                ur.createdAt = ((java.util.Date) created).toInstant();
            } else {
                ur.createdAt = null;
            }

            // new fields
            Object imgObj = r.get("profile_image_url");
            ur.profileImageUrl = imgObj == null ? null : imgObj.toString();

            Object genderObj = r.get("gender");
            ur.gender = genderObj == null ? null : genderObj.toString();

            Object verifiedObj = r.get("is_verified");
            ur.isVerified = verifiedObj == null ? null : Boolean.valueOf(verifiedObj.toString());

            Object mObj = r.get("matches_count");
            ur.matches = mObj == null ? 0 : ((Number) mObj).intValue();

            res.users.add(ur);
        }

        // total count for pagination (same WHERE)
        String countSql = "SELECT COUNT(*) FROM hookup.users u WHERE " + where.sql;
        Object[] countParams = where.params == null ? new Object[]{} : where.params.toArray();
        Number total = jdbc.queryForObject(countSql, countParams, Number.class);
        res.totalCount = total == null ? 0 : total.longValue();

        return res;
    }

    /**
     * Retrieve all photos for a given user id.
     * Returns list of PhotoRow (photoUrl and fullUrl).
     */
    public List<PhotoRow> getUserPhotos(long userId) {
        String sql = "SELECT photo_url FROM hookup.user_photos WHERE user_id = ? ORDER BY photo_url";
        List<Map<String, Object>> rows = jdbc.queryForList(sql, new Object[]{userId});
        List<PhotoRow> out = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            Object p = r.get("photo_url");
            if (p == null) continue;
            String photoUrl = p.toString();
            String fullUrl = photoUrl.startsWith("http://") || photoUrl.startsWith("https://")
                    ? photoUrl
                    : UPLOADS_BASE + (photoUrl.startsWith("/") ? photoUrl.substring(1) : photoUrl);
            out.add(new PhotoRow(photoUrl, fullUrl));
        }
        return out;
    }
}
