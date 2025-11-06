"use client";
import React, { useEffect, useState } from "react";
import styles from "@/css/dashboard/superadmin/TransactionStats.module.css";
import { useAuth } from "@/context/AuthContext";

export default function TransactionStats({ filter }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ totalCount: 0, completedCount: 0 });

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const ok = await refreshAccessToken();
        if (!ok) { setLoading(false); return; }
        const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        const url = `${base}/api/finance/transactions/stats?filter=${encodeURIComponent(filter)}`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) { setLoading(false); return; }
        const data = await res.json();
        if (!mounted) return;
        setStats({
          totalCount: Number(data.totalCount ?? 0),
          completedCount: Number(data.completedCount ?? 0)
        });
      } catch (e) {
        console.error("TransactionStats load error", e);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [filter, refreshAccessToken, fetchWithAuth]);

  const completionRate = stats.totalCount > 0 
    ? ((stats.completedCount / stats.totalCount) * 100).toFixed(1)
    : 0;

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.title}>
          <span className={styles.icon}>📈</span>
          Transaction Analytics
        </div>
        <div className={styles.filterBadge}>{filter}</div>
      </div>
      
      <div className={styles.statsGrid}>
        <div className={`${styles.stat} ${styles.total}`}>
          <div className={styles.statIcon}>🔄</div>
          <div className={styles.statContent}>
            <div className={styles.num}>{loading ? "⋯" : stats.totalCount.toLocaleString()}</div>
            <div className={styles.label}>Total Transactions</div>
          </div>
          <div className={styles.trend}>
            <span className={styles.trendIcon}>📊</span>
            All Periods
          </div>
        </div>

        <div className={`${styles.stat} ${styles.completed}`}>
          <div className={styles.statIcon}>✅</div>
          <div className={styles.statContent}>
            <div className={styles.num}>{loading ? "⋯" : stats.completedCount.toLocaleString()}</div>
            <div className={styles.label}>Completed</div>
          </div>
          <div className={styles.trend}>
            <span className={styles.trendIcon}>⚡</span>
            Successful
          </div>
        </div>

        <div className={`${styles.stat} ${styles.rate}`}>
          <div className={styles.statIcon}>🎯</div>
          <div className={styles.statContent}>
            <div className={styles.num}>{loading ? "⋯" : `${completionRate}%`}</div>
            <div className={styles.label}>Success Rate</div>
          </div>
          <div className={styles.trend}>
            <span className={styles.trendIcon}>📈</span>
            Performance
          </div>
        </div>
      </div>
      
      <div className={styles.footer}>
        <span className={styles.noteIcon}>💡</span>
        <span className={styles.note}>Real-time analytics for selected period • Auto-refresh enabled</span>
      </div>
    </div>
  );
}