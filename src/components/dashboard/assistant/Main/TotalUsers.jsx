"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUsers, faArrowUp, faArrowDown, faMinus } from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/TotalUsers.module.css";
import { useAuth } from "@/context/AuthContext"; 

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function TotalUsers({ isSidebarCollapsed }) {
  const { fetchWithAuth /*, you could add: onAuthError */ } = useAuth();
  const [total, setTotal] = useState(null);
  const [trendPercent, setTrendPercent] = useState(null);
  const [trendType, setTrendType] = useState("neutral"); // "increase" | "neutral" | "decrease"
  const [loading, setLoading] = useState(false);

  // new metrics
  const [verifiedCount, setVerifiedCount] = useState(null);
  const [onlineCount, setOnlineCount] = useState(null);
  const [activeCount, setActiveCount] = useState(null);
  const [maleCount, setMaleCount] = useState(null);
  const [femaleCount, setFemaleCount] = useState(null);
  const [joinedTodayCount, setJoinedTodayCount] = useState(null);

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
    if (isFetchingRef.current) return; // avoid overlapping fetches
    isFetchingRef.current = true;

    try {
      // show loading UI only for the initial fetch
      if (isInitialRef.current) setLoading(true);

      // fetch total
      const totalRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/total-users`, {
        method: "GET"
      });
      if (!totalRes.ok) {
        // handle auth errors specially to avoid repeated spamming
        if (totalRes.status === 401 || totalRes.status === 403) {
          console.warn("Auth error fetching total-users (status " + totalRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        const err = await totalRes.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load total (${totalRes.status})`);
      }
      const totalJson = await totalRes.json();

      // fetch weekly growth
      const growthRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/users-weekly-growth`, {
        method: "GET"
      });
      if (!growthRes.ok) {
        if (growthRes.status === 401 || growthRes.status === 403) {
          console.warn("Auth error fetching users-weekly-growth (status " + growthRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        const err = await growthRes.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load growth (${growthRes.status})`);
      }
      const growthJson = await growthRes.json();

      // fetch summary (all the new counts in one request)
      const summaryRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/summary`, {
        method: "GET"
      });
      if (!summaryRes.ok) {
        if (summaryRes.status === 401 || summaryRes.status === 403) {
          console.warn("Auth error fetching summary (status " + summaryRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        // don't throw here — keep previous summary values if summary endpoint temporarily fails
        console.error("Failed to load summary:", summaryRes.status);
      } else {
        const summaryJson = await summaryRes.json();
        if (isMountedRef.current) {
          setVerifiedCount(Number(summaryJson.verified ?? 0));
          setOnlineCount(Number(summaryJson.online ?? 0));
          setActiveCount(Number(summaryJson.active ?? 0));
          setMaleCount(Number(summaryJson.male ?? 0));
          setFemaleCount(Number(summaryJson.female ?? 0));
          setJoinedTodayCount(Number(summaryJson.joinedToday ?? 0));
        }
      }

      if (!isMountedRef.current) return;
      setTotal(Number(totalJson.total ?? totalJson.current ?? 0));
      setTrendPercent(Number(growthJson.percent ?? 0));
      setTrendType(growthJson.trend ?? "neutral");

      // mark initial as done so future polling is silent
      isInitialRef.current = false;
    } catch (e) {
      console.error("Error fetching user stats:", e);
      // keep previous values (do not overwrite with loading)
    } finally {
      isFetchingRef.current = false;
      if (isMountedRef.current) {
        // only hide the spinner after the initial fetch
        setLoading(false);
      }
    }
  }, [fetchWithAuth]);

  useEffect(() => {
    isMountedRef.current = true;
    // initial fetch
    fetchStats();

    // interval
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

  // small helpers for UI
  const renderTrendIcon = () => {
    if (trendType === "increase") return <FontAwesomeIcon icon={faArrowUp} className={styles.trendIcon} />;
    if (trendType === "decrease") return <FontAwesomeIcon icon={faArrowDown} className={styles.trendIcon} />;
    return <FontAwesomeIcon icon={faMinus} className={styles.trendIcon} />;
  };

  const formattedTotal = total == null ? (loading ? "..." : "—") : total.toLocaleString();
  const absPercent = Math.abs(trendPercent || 0);
  const progressWidth = `${Math.min(100, Math.round(absPercent))}%`;

  return (
    <div className={`${styles.metricCard} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.cardBackground}></div>
      <div className={styles.cardContent}>
        <div className={styles.cardHeader}>
          <div className={styles.iconContainer}>
            <FontAwesomeIcon icon={faUsers} className={styles.icon} />
          </div>
          <h3 className={styles.cardTitle}>Total Users</h3>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.metricValue}>Total: {formattedTotal}</div>
          <div className={styles.metricTrend}>
            <div className={styles.trendIndicator + " " + (trendType === "increase" ? styles.up : trendType === "decrease" ? styles.down : styles.neutral)}>
              {renderTrendIcon()}
              <span className={styles.trendValue}>
                {trendPercent == null ? "—" : `${absPercent.toFixed(2)}%`}
              </span>
            </div>
            <span className={styles.trendLabel}>from last week</span>
          </div>

          {/* NEW: quick summary metrics (inline grid). Uses inline styles so we don't need to change your CSS file */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem", marginTop: "1.25rem" }}>
            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#ff6b6b" }}>{verifiedCount == null ? "—" : verifiedCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Verified</div>
            </div>

            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#ff6b6b" }}>{onlineCount == null ? "—" : onlineCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Online</div>
            </div>

            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#ff6b6b" }}>{activeCount == null ? "—" : activeCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Active</div>
            </div>

            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#ff6b6b" }}>{maleCount == null ? "—" : maleCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Male</div>
            </div>

            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#ff6b6b" }}>{femaleCount == null ? "—" : femaleCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Female</div>
            </div>

            <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#ff6b6b" }}>{joinedTodayCount == null ? "—" : joinedTodayCount.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Joined Today</div>
            </div>
          </div>
        </div>
        <div className={styles.cardFooter}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: progressWidth }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
