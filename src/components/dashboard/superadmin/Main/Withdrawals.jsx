"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCreditCard, faArrowUp, faArrowDown, faMinus } from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/withdraw.module.css";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function Withdrawals({ isSidebarCollapsed }) {
  const { fetchWithAuth } = useAuth();

  const [totalSum, setTotalSum] = useState(null); // overall sum (all time)
  const [currentSum, setCurrentSum] = useState(null); // last 7 days
  const [previousSum, setPreviousSum] = useState(null); // previous 7 days
  const [percent, setPercent] = useState(null);
  const [trend, setTrend] = useState("neutral"); // increase | neutral | decrease
  const [loading, setLoading] = useState(false);
  const [recentTransactions, setRecentTransactions] = useState([]);

  const REFRESH_MS = 30 * 1000; // 30s polling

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

  const fetchWithdrawals = useCallback(async () => {
    if (stopPollingRef.current) return;
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    try {
      if (isInitialRef.current) setLoading(true);

      // summary endpoint returns: totalSum, currentSum, previousSum, percent, trend, recentList
      const res = await fetchWithAuth(`${API_BASE}/api/admin/transactions/withdrawals-summary?limit=50`, {
        method: "GET"
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          console.warn("Auth error fetching withdrawals-summary, stopping polling.");
          stopPolling();
          return;
        }
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load withdrawals summary (${res.status})`);
      }

      const json = await res.json();

      if (!isMountedRef.current) return;

      setTotalSum(Number(json.totalSum ?? 0));
      setCurrentSum(Number(json.currentSum ?? 0));
      setPreviousSum(Number(json.previousSum ?? 0));
      setPercent(Number(json.percent ?? 0));
      setTrend(json.trend ?? "neutral");

      // recent transactions (array)
      setRecentTransactions(Array.isArray(json.recentList) ? json.recentList : []);

      isInitialRef.current = false;
    } catch (e) {
      console.error("Error loading withdrawals summary:", e);
      // keep previous values
    } finally {
      isFetchingRef.current = false;
      if (isMountedRef.current) setLoading(false);
    }
  }, [fetchWithAuth]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchWithdrawals();
    pollingRef.current = setInterval(() => {
      if (!stopPollingRef.current) fetchWithdrawals();
    }, REFRESH_MS);

    return () => {
      isMountedRef.current = false;
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      stopPollingRef.current = true;
    };
  }, [fetchWithdrawals]);

  const renderTrendIcon = () => {
    if (trend === "increase") return <FontAwesomeIcon icon={faArrowUp} className={styles.trendIcon} />;
    if (trend === "decrease") return <FontAwesomeIcon icon={faArrowDown} className={styles.trendIcon} />;
    return <FontAwesomeIcon icon={faMinus} className={styles.trendIcon} />;
  };

  // display amount (total for widget). If you prefer to show currentSum instead, swap it.
  const displayAmount = totalSum == null ? (loading ? "..." : "—") : totalSum.toLocaleString();

  // progress width based on percent (absolute value), capped at 100%
  const absPercent = Math.abs(percent ?? 0);
  const progressWidth = `${Math.min(100, Math.round(absPercent))}%`;

  return (
    <div className={`${styles.metricCard} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.cardBackground}></div>
      <div className={styles.cardContent}>
        <div className={styles.cardHeader}>
          <div className={styles.iconContainer}>
            <FontAwesomeIcon icon={faCreditCard} className={styles.icon} />
          </div>
          <h3 className={styles.cardTitle}>Withdrawals</h3>
        </div>

        <div className={styles.cardBody}>
          <div className={styles.metricValue}>{displayAmount}</div>

          <div className={styles.metricTrend}>
            <div className={styles.trendIndicator + " " + (trend === "increase" ? styles.up : trend === "decrease" ? styles.down : styles.neutral)}>
              {renderTrendIcon()}
              <span className={styles.trendValue}>
                {percent == null ? "—" : `${Math.abs(percent).toFixed(2)}%`}
              </span>
            </div>
            <span className={styles.trendLabel}>from last week </span>
          </div>

          {/* small inline summary: show last 7d vs prev 7d */}
          <div style={{ display: "flex", gap: "1rem", marginTop: "1rem", alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ fontSize: "0.9rem"}}>
              <div style={{ fontWeight: 600, color: "#c20b66"  }}>{currentSum == null ? "—" : currentSum.toLocaleString()}</div>
              <div style={{ fontSize: "0.75rem", color: "#6A0DAD" }}>Last 7 days</div>
            </div>

            <div style={{ fontSize: "0.9rem"}}>
              <div style={{ fontWeight: 600, color: "#c20b66"  }}>{previousSum == null ? "—" : previousSum.toLocaleString()}</div>
              <div style={{ fontSize: "0.75rem", color: "#6A0DAD" }}>Previous 7 days</div>
            </div>

            <div style={{ fontSize: "0.9rem"}}>
              <div style={{ fontWeight: 600, color: "#c20b66"  }}>{recentTransactions.length}</div>
              <div style={{ fontSize: "0.75rem", color: "#6A0DAD" }}>Recent transactions</div>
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
