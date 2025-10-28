"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCoins, faHourglassHalf, faArrowUp, faArrowDown } from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/wallet.module.css";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function Wallet({ isSidebarCollapsed }) {
  const { fetchWithAuth } = useAuth();

  // totals
  const [totalActual, setTotalActual] = useState(null);
  const [totalPending, setTotalPending] = useState(null);

  // percent & trend for each
  const [percentActual, setPercentActual] = useState(null);
  const [percentPending, setPercentPending] = useState(null);
  const [trendActual, setTrendActual] = useState("neutral"); // "increase" | "neutral" | "decrease"
  const [trendPending, setTrendPending] = useState("neutral");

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

      // backend returns keys: totalActual, totalPending, percentActual, percentPending, trendActual, trendPending
      setTotalActual(Number(json.totalActual ?? 0));
      setTotalPending(Number(json.totalPending ?? 0));
      setPercentActual(Number(json.percentActual ?? 0));
      setPercentPending(Number(json.percentPending ?? 0));
      setTrendActual(json.trendActual ?? "neutral");
      setTrendPending(json.trendPending ?? "neutral");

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

  const formattedTotalActual = totalActual == null ? (loading ? "..." : "—") : totalActual.toLocaleString();
  const formattedTotalPending = totalPending == null ? (loading ? "..." : "—") : totalPending.toLocaleString();

  const absPercentActual = Math.abs(percentActual ?? 0);
  const absPercentPending = Math.abs(percentPending ?? 0);

  const progressWidthActual = `${Math.min(100, Math.round(absPercentActual))}%`;
  const progressWidthPending = `${Math.min(100, Math.round(absPercentPending))}%`;

  const isIncreaseActual = trendActual === "increase";
  const isDecreaseActual = trendActual === "decrease";
  const isIncreasePending = trendPending === "increase";
  const isDecreasePending = trendPending === "decrease";

  const trendIndicatorStyleActual = isDecreaseActual
    ? { background: "linear-gradient(135deg,#e53935,#ef5350)", boxShadow: "0 2px 8px rgba(229,57,53,0.28)" }
    : undefined;

  const trendIndicatorStylePending = isDecreasePending
    ? { background: "linear-gradient(135deg,#e53935,#ef5350)", boxShadow: "0 2px 8px rgba(229,57,53,0.28)" }
    : undefined;

  const progressFillStyleActual = isDecreaseActual
    ? { width: progressWidthActual, background: "#e53935" }
    : { width: progressWidthActual, background: undefined };

  const progressFillStylePending = isDecreasePending
    ? { width: progressWidthPending, background: "#e53935" }
    : { width: progressWidthPending, background: undefined };

  return (
    <div className={`${styles.metricCard} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.cardBackground}></div>
      <div className={styles.cardContent}>
        <div className={styles.cardHeader}>
          <div className={styles.iconContainer}>
            <FontAwesomeIcon icon={faCoins} className={styles.icon} />
          </div>
          <h3 className={styles.cardTitle}>Coin Summary</h3>
        </div>

        <div className={styles.cardBody}>
          {/* Two-column layout inside the card body: Actual (left) | Pending (right) */}
          <div className={styles.multiMetrics}>
            <div className={styles.metricBlock}>
              <div className={styles.metricLabel}>Actual coins</div>
              <div className={styles.metricValue}>{formattedTotalActual}</div>

              <div className={styles.metricTrend}>
                <div className={styles.trendIndicator} style={trendIndicatorStyleActual}>
                  <FontAwesomeIcon icon={isDecreaseActual ? faArrowDown : faArrowUp} className={styles.trendIcon} />
                  <span className={styles.trendValue}>
                    {percentActual == null ? "—" : `${absPercentActual.toFixed(2)}%`}
                  </span>
                </div>
              </div>
            </div>

            <div className={styles.metricBlock}>
              <div className={styles.metricLabel}>Pending coins</div>
              <div className={styles.pendingValue}>
                 {formattedTotalPending}
              </div>

              <div className={styles.metricTrend}>
                <div className={styles.trendIndicatorSmall} style={trendIndicatorStylePending}>
                  <FontAwesomeIcon icon={isDecreasePending ? faArrowDown : faArrowUp} className={styles.trendIcon} />
                  <span className={styles.trendValueSmall}>
                    {percentPending == null ? "—" : `${absPercentPending.toFixed(2)}%`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.cardFooter}>
          {/* Two tiny progress bars indicating percent magnitude for both metrics */}
          <div className={styles.dualProgress}>
            <div className={styles.progressBarSmall}>
              <div className={styles.progressFill} style={progressFillStyleActual}></div>
            </div>
            <div className={styles.progressBarSmall}>
              <div className={styles.progressFill} style={progressFillStylePending}></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
