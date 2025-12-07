package com.example.fynder_backend.affiliate;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class AffiliateService {

    private final JdbcTemplate jdbc;

    public AffiliateService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static class SummaryResult {
        public long totalActualCoins;
        public long totalPendingCoins;
        public Instant start;
        public Instant end;
    }

    public static class AffiliateRow {
        public long id; // wallet.id
        public long userId;
        public String username;
        public String phoneNumber;
        public long actualCoins;
        public long pendingCommission;
        public Instant createdAt;
        public Long lastTxnId;
    }

    public static class PagedResult {
        public List<AffiliateRow> rows = new ArrayList<>();
        public long total; // total matching rows (for pagination)
        public int page;
        public int size;
        public Instant start;
        public Instant end;
    }

    private static class Range {
        Instant start;
        Instant end;
    }

    private Range computeRange(String filter) {
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);
        LocalDateTime startLdt;
        LocalDateTime endLdt;

        switch (filter) {
            case "Today":
                startLdt = today.atStartOfDay();
                endLdt = LocalDateTime.now();
                break;
            case "Yesterday":
                startLdt = today.minusDays(1).atStartOfDay();
                endLdt = today.atStartOfDay();
                break;
            case "Last 7 Days":
                startLdt = today.minusDays(6).atStartOfDay(); // include today => 7 days
                endLdt = LocalDateTime.now();
                break;
            case "Last 14 days":
            case "Last 14 days ":
                startLdt = today.minusDays(13).atStartOfDay();
                endLdt = LocalDateTime.now();
                break;
            case "Last 30 Days":
                startLdt = today.minusDays(29).atStartOfDay();
                endLdt = LocalDateTime.now();
                break;
            case "Last 60 Days":
                startLdt = today.minusDays(59).atStartOfDay();
                endLdt = LocalDateTime.now();
                break;
            case "Last 90 Days":
                startLdt = today.minusDays(89).atStartOfDay();
                endLdt = LocalDateTime.now();
                break;
            case "Last 6 Months":
                startLdt = today.minusMonths(6).atStartOfDay();
                endLdt = LocalDateTime.now();
                break;
            case "Last 12 Months":
            case "Last Year":
            case "Last Year ":
                startLdt = today.minusYears(1).atStartOfDay();
                endLdt = LocalDateTime.now();
                break;
            default:
                // default to last 7 days
                startLdt = today.minusDays(6).atStartOfDay();
                endLdt = LocalDateTime.now();
                break;
        }

        ZonedDateTime zStart = startLdt.atZone(zone);
        ZonedDateTime zEnd = endLdt.atZone(zone);
        Range r = new Range();
        r.start = zStart.toInstant();
        r.end = zEnd.toInstant();
        return r;
    }

    /**
     * Compute summary totals
     */
    public SummaryResult computeSummary(String filter) {
        Range r = computeRange(filter);

        String sql = "SELECT COALESCE(SUM(w.actual_coins),0) AS total_actual, COALESCE(SUM(w.pending_commission),0) AS total_pending " +
                "FROM affiliate.wallet w " +
                "WHERE w.created_at >= ?::timestamp AND w.created_at < ?::timestamp";

        Map<String, Object> row = jdbc.queryForMap(sql, Timestamp.from(r.start), Timestamp.from(r.end));

        SummaryResult res = new SummaryResult();
        Number totalActual = (Number) row.get("total_actual");
        Number totalPending = (Number) row.get("total_pending");
        res.totalActualCoins = totalActual == null ? 0 : totalActual.longValue();
        res.totalPendingCoins = totalPending == null ? 0 : totalPending.longValue();
        res.start = r.start;
        res.end = r.end;
        return res;
    }

    /**
     * Paginated list of wallet rows joined with users.username and phone
     * Supports optional phone search (case-insensitive partial match)
     */
    public PagedResult listAffiliates(String filter, int page, int size, String phone) {
        Range r = computeRange(filter);
        if (page < 1) page = 1;
        if (size <= 0) size = 10;
        int offset = (page - 1) * size;

        // Build dynamic WHERE clause depending on whether phone filter is provided.
        StringBuilder sqlBuilder = new StringBuilder();
        sqlBuilder.append("SELECT w.id AS wallet_id, w.user_id, w.actual_coins, w.pending_commission, w.created_at, w.last_txn_id, u.username, u.phone_number ");
        sqlBuilder.append("FROM affiliate.wallet w ");
        sqlBuilder.append("LEFT JOIN hookup.users u ON u.id = w.user_id ");
        sqlBuilder.append("WHERE w.created_at >= ?::timestamp AND w.created_at < ?::timestamp ");

        List<Object> params = new ArrayList<>();
        params.add(Timestamp.from(r.start));
        params.add(Timestamp.from(r.end));

        if (phone != null && !phone.trim().isEmpty()) {
            // case-insensitive partial match
            sqlBuilder.append("AND u.phone_number ILIKE ? ");
            params.add("%" + phone.trim() + "%");
        }

        sqlBuilder.append("ORDER BY w.actual_coins DESC, w.pending_commission DESC, w.created_at DESC, w.id DESC ");
        sqlBuilder.append("LIMIT ? OFFSET ?");

        params.add(size);
        params.add(offset);

        List<Map<String, Object>> rows = jdbc.queryForList(sqlBuilder.toString(), params.toArray());

        PagedResult res = new PagedResult();
        res.page = page;
        res.size = size;
        res.start = r.start;
        res.end = r.end;

        for (Map<String, Object> row : rows) {
            AffiliateRow ar = new AffiliateRow();
            Number walletId = (Number) row.get("wallet_id");
            Number userId = (Number) row.get("user_id");
            Number actual = (Number) row.get("actual_coins");
            Number pending = (Number) row.get("pending_commission");
            Timestamp created = (Timestamp) row.get("created_at");
            Number lastTxn = (Number) row.get("last_txn_id");
            ar.id = walletId == null ? 0 : walletId.longValue();
            ar.userId = userId == null ? 0L : userId.longValue();
            ar.username = (String) row.get("username");
            ar.phoneNumber = (String) row.get("phone_number");
            ar.actualCoins = actual == null ? 0L : actual.longValue();
            ar.pendingCommission = pending == null ? 0L : pending.longValue();
            ar.createdAt = created == null ? null : created.toInstant();
            ar.lastTxnId = lastTxn == null ? null : lastTxn.longValue();
            res.rows.add(ar);
        }

        // total count with same phone filter
        StringBuilder countBuilder = new StringBuilder();
        countBuilder.append("SELECT COUNT(*) FROM affiliate.wallet w LEFT JOIN hookup.users u ON u.id = w.user_id ");
        countBuilder.append("WHERE w.created_at >= ?::timestamp AND w.created_at < ?::timestamp ");
        List<Object> countParams = new ArrayList<>();
        countParams.add(Timestamp.from(r.start));
        countParams.add(Timestamp.from(r.end));
        if (phone != null && !phone.trim().isEmpty()) {
            countBuilder.append("AND u.phone_number ILIKE ? ");
            countParams.add("%" + phone.trim() + "%");
        }
        Number totalCount = jdbc.queryForObject(countBuilder.toString(), countParams.toArray(), Number.class);
        res.total = totalCount == null ? 0 : totalCount.longValue();

        return res;
    }
}
