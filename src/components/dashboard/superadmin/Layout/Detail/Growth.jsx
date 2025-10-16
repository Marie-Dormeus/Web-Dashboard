"use client";
import React, { useEffect, useState, useMemo } from 'react';
import styles from '@/css/dashboard/superadmin/Growth.module.css';
import { useAuth } from '@/context/AuthContext'; // adjust import path to where your AuthContext lives

const FILTERS = [
  "Today",
  "Yesterday",
  "Last 7 Days",
  "Last 14 days",
  "Last 30 Days",
  "Last 60 Days",
  "Last 90 Days",
  "Last 6 Months",
  "Last Year"
];

const Growth = ({ isSidebarCollapsed }) => {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [filter, setFilter] = useState("Last 7 Days");
  const [loading, setLoading] = useState(false);
  const [labels, setLabels] = useState([]);
  const [counts, setCounts] = useState([]);
  const [stats, setStats] = useState({
    totalGrowthPercent: 0,
    peakCount: 0,
    peakLabel: '',
    bestLabel: '',
    trendUp: true
  });

  // compute trends per bucket (compare to previous bucket)
  const trends = useMemo(() => {
    const t = [];
    for (let i = 0; i < counts.length; i++) {
      const prev = i > 0 ? counts[i - 1] : 0;
      t.push(counts[i] >= prev ? 'up' : 'down');
    }
    return t;
  }, [counts]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);

      // Ensure token exists / is valid before making request
      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        // no valid token - do not call backend
        setLoading(false);
        setLabels([]);
        setCounts([]);
        setStats(prev => ({ ...prev, totalGrowthPercent: 0 }));
        return;
      }

      try {
        // call backend
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
        const url = `${apiBase}/api/analytics/growth?filter=${encodeURIComponent(filter)}`;
        const res = await fetchWithAuth(url, { method: 'GET' });
        if (!res.ok) {
          // handle gracefully
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!mounted) return;

        // set state
        setLabels(data.labels || []);
        setCounts(data.counts || []);
        setStats({
          totalGrowthPercent: data.totalGrowthPercent ?? 0,
          peakCount: data.peakCount ?? 0,
          peakLabel: data.peakLabel ?? '',
          bestLabel: data.bestLabel ?? '',
          trendUp: data.trendUp ?? true
        });
      } catch (e) {
        console.error("Failed to fetch growth:", e);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, [filter, refreshAccessToken, fetchWithAuth]);

  const maxValue = counts.length ? Math.max(...counts) : 1;

  const getBarColor = (value, trend) => {
    // keep your original purple gradient style
    return 'linear-gradient(to top, #6A0DAD, #9C8FFF)';
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.header}>
        <h2 className={styles.title}>App Growth Analytics</h2>
        <div className={styles.timeFilter}>
          <select
            className={styles.select}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {FILTERS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
      </div>

      <div className={styles.chartContainer}>
        <div className={styles.yAxis}>
          <span>100%</span>
          <span>75%</span>
          <span>50%</span>
          <span>25%</span>
          <span>0%</span>
        </div>
        <div className={styles.chart}>
          {labels.length === 0 && !loading ? (
            <div style={{ padding: 20, color: '#8d6e63' }}>No data</div>
          ) : (
            labels.map((lbl, index) => {
              const cnt = counts[index] ?? 0;
              // height relative to max count
              const heightPct = maxValue === 0 ? 0 : Math.round((cnt / maxValue) * 100);
              const trend = trends[index] || 'up';
              return (
                <div key={index} className={styles.barContainer}>
                  <div
                    className={`${styles.bar} ${styles[trend]}`}
                    style={{
                      height: `${heightPct}%`,
                      background: getBarColor(cnt, trend)
                    }}
                    title={`${lbl} — ${cnt} new users`}
                  >
                    <span className={styles.barValue}>{heightPct}%</span>
                    <div className={styles.trendIndicator}>
                      {trend === 'up' ? '↗' : '↘'}
                    </div>
                  </div>
                  <span className={styles.barLabel}>{lbl}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📈</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats.totalGrowthPercent >= 0 ? `+${stats.totalGrowthPercent}%` : `${stats.totalGrowthPercent}%`}</div>
            <div className={styles.statLabel}>Total Growth</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🏆</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats.peakCount}</div>
            <div className={styles.statLabel}>Peak Performance</div>
            <div style={{ fontSize: '0.75rem', color: '#8d6e63' }}>{stats.peakLabel}</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>📅</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats.bestLabel}</div>
            <div className={styles.statLabel}>{labels.length <= 1 ? 'Best Hour' : 'Best Period'}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Growth;
