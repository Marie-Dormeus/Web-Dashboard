package com.example.fynder_backend.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * LocationService (simplified)
 *
 * - Removed top-regions and all reverse geocoding / caching logic.
 * - Keeps getAllUsersForMap and searchUsersForMap.
 * - Keeps profile_image_url normalization and returns a coarsened _marker for mapping.
 */
@Service
public class LocationService {

    private final JdbcTemplate jdbc;

    // CDN base for images - change if needed
    private static final String IMAGE_CDN_BASE = "https://app.fyndr.live/uploads/";

    public LocationService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> getAllUsersForMap() {
        String sql = "SELECT id, username, phone_number, profile_image_url, status, is_online, last_seen, latitude, longitude FROM hookup.users WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND is_active = true";
        List<Map<String, Object>> rows = jdbc.queryForList(sql);

        List<Map<String, Object>> users = rows.stream().map(this::rowToUserSafe).collect(Collectors.toList());
        return Map.of("users", users);
    }

    public Map<String, Object> searchUsersForMap(String q) {
        String sql = "SELECT id, username, phone_number, profile_image_url, status, is_online, last_seen, latitude, longitude FROM hookup.users WHERE (username ILIKE ? OR phone_number ILIKE ?) AND latitude IS NOT NULL AND longitude IS NOT NULL AND is_active = true LIMIT 200";
        String like = "%" + q + "%";
        List<Map<String, Object>> rows = jdbc.queryForList(sql, like, like);
        List<Map<String, Object>> users = rows.stream().map(this::rowToUserSafe).collect(Collectors.toList());
        return Map.of("users", users);
    }

    /**
     * Convert DB row to a safe map for the frontend:
     * - returns marker (_marker) for drawing (coarsened)
     * - returns profile_image_url as a full CDN URL when possible
     *
     * No regionName or geocoding is provided.
     */
    private Map<String, Object> rowToUserSafe(Map<String, Object> row) {
        Number idn = (Number) row.get("id");
        Long id = idn != null ? idn.longValue() : null;
        Map<String, Object> m = new HashMap<>();
        m.put("id", id);
        m.put("username", row.get("username"));
        m.put("phone_number", row.get("phone_number"));

        // Normalize profile image URL:
        Object rawImg = row.get("profile_image_url");
        String profileUrl = null;
        if (rawImg != null) {
            String img = String.valueOf(rawImg).trim();
            if (img.startsWith("http://") || img.startsWith("https://")) {
                profileUrl = img;
            } else if (!img.isEmpty()) {
                // prefix with CDN base
                profileUrl = IMAGE_CDN_BASE + img;
            }
        }
        m.put("profile_image_url", profileUrl);

        m.put("status", row.get("status"));
        m.put("is_online", row.get("is_online"));
        m.put("last_seen", row.get("last_seen"));

        Double lat = row.get("latitude") != null ? ((Number) row.get("latitude")).doubleValue() : null;
        Double lon = row.get("longitude") != null ? ((Number) row.get("longitude")).doubleValue() : null;
        if (lat != null && lon != null) {
            double rl = round(lat, 4);
            double rlon = round(lon, 4);
            Map<String, Object> marker = Map.of("lat", rl, "lng", rlon);
            m.put("_marker", marker);

            // No regionName returned (per your instruction)
        }

        return m;
    }

    private double round(double v, int decimals) {
        double factor = Math.pow(10, decimals);
        return Math.round(v * factor) / factor;
    }
}
