"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faComments, faArrowUp, faArrowDown, faMinus } from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/Conversations.module.css";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function Conversations({ isSidebarCollapsed }) {
  const { fetchWithAuth } = useAuth();
  const [total, setTotal] = useState(null);
  const [messagesTotal, setMessagesTotal] = useState(null); // NEW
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

      const totalRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/total-conversations`, { method: "GET" });
      if (!totalRes.ok) {
        if (totalRes.status === 401 || totalRes.status === 403) {
          console.warn("Auth error fetching total-conversations (status " + totalRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        const err = await totalRes.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load total (${totalRes.status})`);
      }
      const totalJson = await totalRes.json();

      const growthRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/conversations-weekly-growth`, { method: "GET" });
      if (!growthRes.ok) {
        if (growthRes.status === 401 || growthRes.status === 403) {
          console.warn("Auth error fetching conversations-weekly-growth (status " + growthRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        const err = await growthRes.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load growth (${growthRes.status})`);
      }
      const growthJson = await growthRes.json();

      // NEW: fetch messages total
      const messagesRes = await fetchWithAuth(`${API_BASE}/api/admin/stats/total-messages`, { method: "GET" });
      if (!messagesRes.ok) {
        if (messagesRes.status === 401 || messagesRes.status === 403) {
          console.warn("Auth error fetching total-messages (status " + messagesRes.status + "). Stopping polling.");
          stopPolling();
          return;
        }
        // don't throw — keep previous messagesTotal if temporarily failing
        console.error("Failed to load total-messages:", messagesRes.status);
      } else {
        const messagesJson = await messagesRes.json();
        if (isMountedRef.current) {
          setMessagesTotal(Number(messagesJson.total ?? messagesJson.count ?? 0));
        }
      }

      if (!isMountedRef.current) return;
      setTotal(Number(totalJson.total ?? totalJson.current ?? 0));
      setTrendPercent(Number(growthJson.percent ?? 0));
      setTrendType(growthJson.trend ?? "neutral");

      isInitialRef.current = false;
    } catch (e) {
      console.error("Error fetching conversation stats:", e);
    } finally {
      isFetchingRef.current = false;
      if (isMountedRef.current) setLoading(false);
    }
  }, [fetchWithAuth]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchStats();
    pollingRef.current = setInterval(fetchStats, REFRESH_MS);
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

  // progress width is magnitude clamped to 100%
  const progressWidth = Math.min(100, Math.abs(trendPercent || 0));

  return (
    <div className={`${styles.metricCard} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.cardBackground}></div>
      <div className={styles.cardContent}>
        <div className={styles.cardHeader}>
          <div className={styles.iconContainer}>
            <FontAwesomeIcon icon={faComments} className={styles.icon} />
          </div>
          <h3 className={styles.cardTitle}>Chats</h3>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.metricValue}>Total: {formattedTotal}</div>
          <div className={styles.metricTrend}>
            <div className={`${styles.trendIndicator} ${trendType === "decrease" ? styles.down : ""}`}>
              {renderTrendIcon()}
              <span className={styles.trendValue}>
                {trendPercent == null ? "—" : `${Math.abs(trendPercent).toFixed(2)}%`}
              </span>
            </div>
            <span className={styles.trendLabel}>from last week</span>
          </div>

          {/* NEW: show total messages (inline small metric) */}
          <div style={{ marginTop: "1rem", display: "flex", gap: "1rem", alignItems: "center" }}>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#7e57c2" }}>{messagesTotal == null ? "—" : messagesTotal.toLocaleString()}</div>
              <div style={{ fontSize: "0.8rem", color: "#6A0DAD" }}>Total Messages</div>
            </div>
          </div>
        </div>
        <div className={styles.cardFooter}>
          <div className={styles.progressBar}>
            <div
              className={`${styles.progressFill} ${trendType === "decrease" ? styles.downFill : ""}`}
              style={{ width: `${progressWidth}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
