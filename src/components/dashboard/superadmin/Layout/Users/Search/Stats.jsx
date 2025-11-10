// components/Search/Stats.jsx
import React, { useEffect, useState } from "react";
import styles from "./Stats.module.css";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

export default function Stats({ userId }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) { setStats(null); return; }
    let mounted = true;
    const load = async () => {
      setLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) return;
      try {
        const url = `${API_BASE}/api/dating/users/${userId}/stats`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setStats(data);
      } catch (e) {
        console.error(e);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [userId, refreshAccessToken, fetchWithAuth]);

  if (!userId) {
    return (
      <div className={styles.placeholder}>
        <span className={styles.placeholderIcon}>📊</span>
        <h4>User Statistics</h4>
        <p>Select a user to view their match statistics</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.card}>
        <div className={styles.loading}>
          <div className={styles.loadingSpinner}></div>
          <span>Loading stats...</span>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className={styles.card}>
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>📊</span>
          <span>No statistics available</span>
        </div>
      </div>
    );
  }

  const statItems = [
    {
      icon: "💘",
      label: "Matches Initiated",
      value: stats.matchesInitiated || 0,
      color: "#667eea"
    },
    {
      icon: "✅",
      label: "Matches Completed",
      value: stats.matchesCompleted || 0,
      color: "#4CAF50"
    },
    {
      icon: "📈",
      label: "Success Rate",
      value: `${stats.successRate || 0}%`,
      color: "#FF9800"
    }
  ];

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.icon}>📊</span>
        <h3 className={styles.title}>Match Statistics</h3>
      </div>
      
      <div className={styles.statsGrid}>
        {statItems.map((item, index) => (
          <div key={index} className={styles.statItem}>
            <div 
              className={styles.statIcon}
              style={{ backgroundColor: `${item.color}20`, borderColor: item.color }}
            >
              <span>{item.icon}</span>
            </div>
            <div className={styles.statContent}>
              <div className={styles.statValue}>{item.value}</div>
              <div className={styles.statLabel}>{item.label}</div>
            </div>
            <div 
              className={styles.statTrend}
              style={{ color: item.color }}
            >
              ↗
            </div>
          </div>
        ))}
      </div>
      
      <div className={styles.footer}>
        <div className={styles.performance}>
          <span className={styles.performanceLabel}>Overall Performance:</span>
          <span 
            className={styles.performanceValue}
            style={{ 
              color: (stats.successRate || 0) > 50 ? '#4CAF50' : 
                     (stats.successRate || 0) > 25 ? '#FF9800' : '#F44336'
            }}
          >
            {(stats.successRate || 0) > 50 ? 'Excellent' : 
             (stats.successRate || 0) > 25 ? 'Good' : 'Needs Improvement'}
          </span>
        </div>
      </div>
    </div>
  );
}