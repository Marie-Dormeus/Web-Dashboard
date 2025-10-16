"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCoins, faArrowUp, faArrowDown } from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/wallet.module.css";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function Wallet({ isSidebarCollapsed }) {
  const { fetchWithAuth } = useAuth();
  const [total, setTotal] = useState(null);
  const [percent, setPercent] = useState(null);
  const [trend, setTrend] = useState("neutral"); // "increase" | "neutral" | "decrease"
  const [loading, setLoading] = useState(false);

  const REFRESH_MS = 30 * 1000;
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

  const fetchSummary = useCallback(async () => {
    if (stopPollingRef.current) return;
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    try {
      if (isInitialRef.current) setLoading(true);

      const res = await fetchWithAuth(`${API_BASE}/api/admin/wallet/summary`, { method: "GET" });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          console.warn("Auth error fetching wallet summary. Stopping polling.");
          stopPolling();
          return;
        }
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load wallet summary (${res.status})`);
      }
      const json = await res.json();
      if (!isMountedRef.current) return;

      setTotal(Number(json.total ?? 0));
      setPercent(Number(json.percent ?? 0));
      setTrend(json.trend ?? "neutral");

      isInitialRef.current = false;
    } catch (e) {
      console.error("Error fetching wallet summary:", e);
    } finally {
      isFetchingRef.current = false;
      if (isMountedRef.current) setLoading(false);
    }
  }, [fetchWithAuth]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchSummary();
    pollingRef.current = setInterval(() => {
      if (!stopPollingRef.current) fetchSummary();
    }, REFRESH_MS);

    return () => {
      isMountedRef.current = false;
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      stopPollingRef.current = true;
    };
  }, [fetchSummary]);

  const formattedTotal = total == null ? (loading ? "..." : "—") : total.toLocaleString();
  const absPercent = Math.abs(percent ?? 0);
  const progressWidth = `${Math.min(100, Math.round(absPercent))}%`;

  // determine icon and styles based on trend
  const isIncrease = trend === "increase";
  const isDecrease = trend === "decrease";

  const trendIndicatorStyle = isDecrease
    ? { background: "linear-gradient(135deg,#e53935,#ef5350)", boxShadow: "0 2px 8px rgba(229,57,53,0.28)" }
    : undefined; // default CSS green/goldenrod will apply (your CSS currently uses green gradient; you may want to keep goldenrod theme)

  const progressFillStyle = isDecrease
    ? { width: progressWidth, background: "#e53935" } // red for decrease
    : { width: progressWidth, background: undefined }; // let CSS goldenrod handle it for increase/neutral

  return (
    <div className={`${styles.metricCard} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.cardBackground}></div>
      <div className={styles.cardContent}>
        <div className={styles.cardHeader}>
          <div className={styles.iconContainer}>
            <FontAwesomeIcon icon={faCoins} className={styles.icon} />
          </div>
          <h3 className={styles.cardTitle}>Coin</h3>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.metricValue}>{formattedTotal}</div>
          <div className={styles.metricTrend}>
            <div className={styles.trendIndicator} style={trendIndicatorStyle}>
              <FontAwesomeIcon icon={isDecrease ? faArrowDown : faArrowUp} className={styles.trendIcon} />
              <span className={styles.trendValue}>
                {percent == null ? "—" : `${absPercent.toFixed(2)}%`}
              </span>
            </div>
            <span className={styles.trendLabel}>from last week</span>
          </div>
        </div>
        <div className={styles.cardFooter}>
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={progressFillStyle}></div>
          </div>
        </div>
      </div>
    </div>
  );
}
