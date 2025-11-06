import React, { useEffect, useState, useCallback, useRef } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDollarSign, faArrowUp, faArrowDown, faMinus } from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/Revenuebox.module.css";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

// helper formatting
const currencyFormatter = new Intl.NumberFormat(undefined, { style: "currency", currency: "KES", maximumFractionDigits: 2 });

export default function Revenue({ isSidebarCollapsed }) {
  const { fetchWithAuth } = useAuth();

  // main numbers
  const [total, setTotal] = useState(null);
  const [today, setToday] = useState(null);
  const [last7, setLast7] = useState(null);

  // percent & trend
  const [trendPercent, setTrendPercent] = useState(null);
  const [trendType, setTrendType] = useState("neutral"); // "increase" | "neutral" | "decrease"

  const [loading, setLoading] = useState(false);
  const REFRESH_MS = 30 * 1000; // 30 seconds

  const isMountedRef = useRef(true);
  const isFetchingRef = useRef(false);
  const isInitialRef = useRef(true);
  const pollingRef = useRef(null);
  const stopPollingRef = useRef(false);

  const stopPolling = () => {
    stopPollingRef.current = true;
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  const fetchStats = useCallback(async () => {
    if (stopPollingRef.current) return;
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    try {
      if (isInitialRef.current) setLoading(true);

      // Fetch summary (total, today, last7, percent, trend)
      const res = await fetchWithAuth(`${API_BASE}/api/admin/stats/revenue-summary`, { method: "GET" });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          console.warn("Auth error fetching revenue-summary (status " + res.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load revenue-summary (${res.status})`);
      }
      const json = await res.json();

      if (!isMountedRef.current) return;

      // API returns BigDecimal-like numbers; ensure numeric conversion
      // the JSON might contain numbers (e.g. 24580.50) or strings depending on serializer
      const toNumber = v => {
        if (v === null || v === undefined) return 0;
        if (typeof v === "number") return v;
        const parsed = Number(v);
        return isNaN(parsed) ? 0 : parsed;
      };

      setTotal(toNumber(json.total));
      setToday(toNumber(json.today));
      setLast7(toNumber(json.last7));
      setTrendPercent(Number(json.percent ?? 0));
      setTrendType(json.trend ?? "neutral");

      isInitialRef.current = false;
    } catch (e) {
      console.error("Error fetching revenue stats:", e);
      // keep previous values
    } finally {
      isFetchingRef.current = false;
      if (isMountedRef.current) setLoading(false);
    }
  }, [fetchWithAuth]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchStats();

    pollingRef.current = setInterval(() => {
      if (!stopPollingRef.current) fetchStats();
    }, REFRESH_MS);

    return () => {
      isMountedRef.current = false;
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      stopPollingRef.current = true;
    };
  }, [fetchStats]);

  const renderTrendIcon = () => {
    if (trendType === "increase") return <FontAwesomeIcon icon={faArrowUp} className={styles.trendIcon} />;
    if (trendType === "decrease") return <FontAwesomeIcon icon={faArrowDown} className={styles.trendIcon} />;
    return <FontAwesomeIcon icon={faMinus} className={styles.trendIcon} />;
  };

  // display formatting
  const formattedTotal = total == null ? (loading ? "..." : "—") : currencyFormatter.format(total);
  const formattedToday = today == null ? "—" : currencyFormatter.format(today);
  const formattedLast7 = last7 == null ? "—" : currencyFormatter.format(last7);

  // progress width follows absolute percent magnitude, clamped to 0..100
  const absPercent = Math.abs(trendPercent || 0);
  const progressWidth = `${Math.min(100, Math.round(absPercent))}%`;

  // inline styles to override green -> red when decrease
  const trendBgStyle = trendType === "decrease"
    ? { background: "linear-gradient(135deg, #e53935, #ef5350)", boxShadow: "0 2px 8px rgba(229,57,53,0.28)" }
    : {}; // default uses CSS gradient

  const progressFillStyle = trendType === "decrease"
    ? { width: progressWidth, background: "linear-gradient(90deg, #e53935, #ef5350)" }
    : { width: progressWidth };

  return (
    <div className={`${styles.metricCard} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.cardBackground}></div>
      <div className={styles.cardContent}>
        <div className={styles.cardHeader}>
          <div className={styles.iconContainer}>
            <FontAwesomeIcon icon={faDollarSign} className={styles.icon} />
          </div>
          <h3 className={styles.cardTitle}>Revenue</h3>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.metricValue}>Total: {formattedTotal}</div>

          <div className={styles.metricTrend}>
            <div className={styles.trendIndicator} style={trendBgStyle}>
              {renderTrendIcon()}
              <span className={styles.trendValue} style={{ marginLeft: 6 }}>
                {trendPercent == null ? "—" : `${Math.abs(trendPercent).toFixed(2)}%`}
              </span>
            </div>
            <span className={styles.trendLabel}>from last week</span>
          </div>


          <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "0.75rem", marginTop:"1rem" }}>
            <div style={{ fontSize: "0.9rem" }}>
              <div style={{ fontWeight: 400, color: "#26a69a" }}>{formattedToday}</div>
              <div style={{ fontSize: "0.78rem", color: "#6A0DAD" }}>Today</div>
            </div>

            <div style={{ fontSize: "0.9rem" }}>
              <div style={{ fontWeight: 400,color: "#26a69a" }}>{formattedLast7}</div>
              <div style={{ fontSize: "0.78rem", color: "#6A0DAD" }}>Last 7 days</div>
            </div>
          </div>
        </div>

        <div className={styles.cardFooter}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={progressFillStyle}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
