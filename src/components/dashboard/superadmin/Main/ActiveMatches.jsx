"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart, faArrowUp, faArrowDown, faMinus } from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/ActiveMatches.module.css";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function ActiveMatches({ isSidebarCollapsed }) {
  const { fetchWithAuth } = useAuth();
  const [total, setTotal] = useState(null);
  const [trendPercent, setTrendPercent] = useState(null);
  const [trendType, setTrendType] = useState("neutral");
  const [loading, setLoading] = useState(false);
  const REFRESH_MS = 30 * 1000; // 30 seconds

  // new metrics
  const [pendingCount, setPendingCount] = useState(null);
  const [completedCount, setCompletedCount] = useState(null);
  const [todayMatchedCount, setTodayMatchedCount] = useState(null);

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

      const totalRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/total-matches`, { method: "GET" });
      if (!totalRes.ok) {
        if (totalRes.status === 401 || totalRes.status === 403) {
          console.warn("Auth error fetching total-matches (status " + totalRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        const err = await totalRes.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load total matches (${totalRes.status})`);
      }
      const totalJson = await totalRes.json();

      const growthRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/matches-weekly-growth`, { method: "GET" });
      if (!growthRes.ok) {
        if (growthRes.status === 401 || growthRes.status === 403) {
          console.warn("Auth error fetching matches-weekly-growth (status " + growthRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        const err = await growthRes.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load match growth (${growthRes.status})`);
      }
      const growthJson = await growthRes.json();

      // fetch summary (pending, completed, todayMatched, and also includes totalActive + growth fields)
      const summaryRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/matches-summary`, { method: "GET" });
      if (!summaryRes.ok) {
        if (summaryRes.status === 401 || summaryRes.status === 403) {
          console.warn("Auth error fetching matches-summary (status " + summaryRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        console.error("Failed to load matches-summary:", summaryRes.status);
      } else {
        const summaryJson = await summaryRes.json();
        if (isMountedRef.current) {
          setPendingCount(Number(summaryJson.pending ?? 0));
          setCompletedCount(Number(summaryJson.completed ?? 0));
          setTodayMatchedCount(Number(summaryJson.todayMatched ?? 0));
          // if server returns totalActive and growth fields there is overlap with other responses; we prefer the explicit endpoints result
          setTotal(Number(summaryJson.totalActive ?? totalJson.total ?? totalJson.current ?? 0));
        }
      }

      if (!isMountedRef.current) return;
      // ensure we still set the main values if summary didn't include them
      setTotal(prev => prev ?? Number(totalJson.total ?? totalJson.current ?? 0));
      setTrendPercent(Number(growthJson.percent ?? 0));
      setTrendType(growthJson.trend ?? "neutral");

      isInitialRef.current = false;
    } catch (e) {
      console.error("Error fetching match stats:", e);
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

  const formattedTotal = total == null ? (loading ? "..." : "—") : total.toLocaleString();

  return (
    <div className={`${styles.metricCard} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.cardBackground}></div>
      <div className={styles.cardContent}>
        <div className={styles.cardHeader}>
          <div className={styles.iconContainer}>
            <FontAwesomeIcon icon={faHeart} className={styles.icon} />
          </div>
          <h3 className={styles.cardTitle}>Active Matches</h3>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.metricValue}>Total: {formattedTotal}</div>
          <div className={styles.metricTrend}>
            <div className={`${styles.trendIndicator} ${trendType === "increase" ? styles.up : trendType === "decrease" ? styles.down : styles.neutral}`}>
              {renderTrendIcon()}
              <span className={styles.trendValue}>
                {trendPercent == null ? "—" : `${Math.abs(trendPercent).toFixed(2)}%`}
              </span>
            </div>
            <span className={styles.trendLabel}>from last week</span>
          </div>

          {/* NEW: quick summary metrics (inline grid). Inline styles used so CSS module is unchanged */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem", marginTop: "1.25rem" }}>
            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#29b6f6" }}>{pendingCount == null ? "—" : pendingCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Pending</div>
            </div>

            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#29b6f6" }}>{completedCount == null ? "—" : completedCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Completed</div>
            </div>

            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#29b6f6" }}>{todayMatchedCount == null ? "—" : todayMatchedCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Today Matches</div>
            </div>
          </div>
        </div>
        <div className={styles.cardFooter}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${Math.min(100, Math.abs(trendPercent || 0))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
