"use client";
import React, { useEffect, useState, useMemo, useRef } from "react";
import styles from "@/css/dashboard/superadmin/Growth.module.css";
import { useAuth } from "@/context/AuthContext";

const Growth = ({ isSidebarCollapsed }) => {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [labels, setLabels] = useState([]);
  const [counts, setCounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [rawRows, setRawRows] = useState(null);
  const [activeIndex, setActiveIndex] = useState(null);
  const [totalSignups, setTotalSignups] = useState(0);
  const [peakDay, setPeakDay] = useState({ day: "", count: 0 });
  const [trendDirection, setTrendDirection] = useState("neutral");

  const chartRef = useRef(null);
  const [chartInnerHeight, setChartInnerHeight] = useState(180);

  // Calculate metrics when data changes
  useEffect(() => {
    if (counts.length > 0) {
      const total = counts.reduce((sum, count) => sum + count, 0);
      setTotalSignups(total);
      
      const maxCount = Math.max(...counts);
      const maxIndex = counts.indexOf(maxCount);
      setPeakDay({
        day: labels[maxIndex] || "Unknown",
        count: maxCount
      });

      // Determine trend (compare last 3 days average vs first 3 days)
      if (counts.length >= 6) {
        const recentAvg = (counts[counts.length-1] + counts[counts.length-2] + counts[counts.length-3]) / 3;
        const earlyAvg = (counts[0] + counts[1] + counts[2]) / 3;
        setTrendDirection(recentAvg > earlyAvg ? "up" : recentAvg < earlyAvg ? "down" : "neutral");
      }
    }
  }, [counts, labels]);

  useEffect(() => {
    const measure = () => {
      const el = chartRef.current;
      if (!el) return;
      const h = Math.max(40, el.clientHeight - 16);
      setChartInnerHeight(h);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setErrorMsg("");
      setRawRows(null);

      const ok = await refreshAccessToken();
      if (!ok) {
        setErrorMsg("Not authenticated");
        setLoading(false);
        return;
      }

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        const url = `${apiBase}/api/analytics/growth`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) {
          setErrorMsg(`Server error ${res.status}`);
          setLoading(false);
          return;
        }
        const data = await res.json();
        
        if (!mounted) return;

        const newLabels = Array.isArray(data.labels) ? data.labels : [];
        const newCounts = Array.isArray(data.counts) ? data.counts : [];
        
        setLabels(newLabels);
        setCounts(newCounts);

        const allZero = newCounts.length > 0 && newCounts.every(c => c === 0);
        const noData = !Array.isArray(newCounts) || newCounts.length === 0;
        if (allZero || noData) {
          try {
            const rawUrl = `${apiBase}/api/analytics/growth/raw`;
            const rawRes = await fetchWithAuth(rawUrl, { method: "GET" });
            if (rawRes.ok) {
              const rawJson = await rawRes.json();
              if (mounted) setRawRows(rawJson);
            }
          } catch (err) {
            console.debug("DEBUG /growth/raw error:", err);
          }
        }
      } catch (e) {
        console.error("Failed to fetch growth:", e);
        setErrorMsg("Failed to load data");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, [refreshAccessToken, fetchWithAuth]);

  const maxValue = useMemo(() => {
    if (!counts || counts.length === 0) return 1;
    const m = Math.max(...counts);
    return m <= 0 ? 1 : m;
  }, [counts]);

  const pixelHeights = useMemo(() => {
    if (!counts || counts.length === 0) return [];
    return counts.map(c => {
      const px = Math.round((c / maxValue) * chartInnerHeight * 0.85);
      return c === 0 ? 4 : Math.max(8, px);
    });
  }, [counts, maxValue, chartInnerHeight]);

  const getGradientForIndex = (index, count) => {
    const percentage = (count / maxValue) * 100;
    
    if (percentage > 90) return "gradient-rainbow";
    if (percentage > 70) return "gradient-purple";
    if (percentage > 50) return "gradient-blue";
    if (percentage > 30) return "gradient-teal";
    return "gradient-green";
  };

  const getDayOfWeek = (label) => {
    const date = new Date(label);
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const formatDateLabel = (label) => {
    const date = new Date(label);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ""}`}>
      {/* Header with title and stats */}
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <div className={styles.titleWrapper}>
            <h1 className={styles.title}>User Growth Analytics</h1>
            <p className={styles.subtitle}>Daily signups over the past week</p>
          </div>
        </div>

        {/* Stats Overview */}
        <div className={styles.statsOverview}>
          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.totalIcon}`}>📈</div>
            <div className={styles.statContent}>
              <div className={styles.statValue}>{totalSignups}</div>
              <div className={styles.statLabel}>Total Signups</div>
            </div>
          </div>
          
          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.peakIcon}`}>👑</div>
            <div className={styles.statContent}>
              <div className={styles.statValue}>{peakDay.count}</div>
              <div className={styles.statLabel}>Peak ({peakDay.day ? formatDateLabel(peakDay.day) : 'N/A'})</div>
            </div>
          </div>
          
          <div className={`${styles.statCard} ${styles.trendCard} ${styles[`trend-${trendDirection}`]}`}>
            <div className={`${styles.statIcon} ${styles.trendIcon}`}>
              {trendDirection === "up" ? "📈" : trendDirection === "down" ? "📉" : "➡️"}
            </div>
            <div className={styles.statContent}>
              <div className={styles.statValue}>
                {trendDirection === "up" ? "Growing" : trendDirection === "down" ? "Declining" : "Stable"}
              </div>
              <div className={styles.statLabel}>Trend</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className={styles.chartArea}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.loadingSpinner}>
              <div className={styles.spinnerCircle}></div>
              <div className={styles.spinnerText}>Loading growth data...</div>
            </div>
          </div>
        ) : errorMsg ? (
          <div className={styles.errorState}>
            <div className={styles.errorIcon}>⚠️</div>
            <div className={styles.errorText}>{errorMsg}</div>
            <button 
              className={styles.retryButton}
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        ) : labels.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📊</div>
            <div className={styles.emptyText}>No signups in the last 7 days</div>
            <div className={styles.emptySubtext}>Start promoting your platform to see growth!</div>
          </div>
        ) : (
          <div className={styles.chartWrapper}>
            {/* Chart Grid Lines */}
            <div className={styles.chartGrid}>
              {[0, 25, 50, 75, 100].map((percent, i) => (
                <div key={i} className={styles.gridLine}>
                  <div className={styles.gridLabel}>{Math.round((percent / 100) * maxValue)}</div>
                  <div className={styles.gridLineInner}></div>
                </div>
              ))}
            </div>

            {/* Chart Bars */}
            <div className={styles.chart} ref={chartRef}>
              {labels.map((lbl, idx) => {
                const heightPx = pixelHeights[idx] ?? 4;
                const count = counts[idx] ?? 0;
                const isMax = count === Math.max(...counts);
                const isActive = activeIndex === idx;
                const dayOfWeek = getDayOfWeek(lbl);
                const gradientClass = getGradientForIndex(idx, count);
                const yesterdayCount = idx > 0 ? counts[idx - 1] : null;
                const change = yesterdayCount !== null ? count - yesterdayCount : null;

                return (
                  <div 
                    className={`${styles.barWrapper} ${isActive ? styles.active : ''}`}
                    key={`${lbl}-${idx}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    {/* Bar Tooltip */}
                    <div className={`${styles.barTooltip} ${isActive ? styles.tooltipVisible : ''}`}>
                      <div className={styles.tooltipHeader}>
                        <span className={styles.tooltipDay}>{dayOfWeek}</span>
                        <span className={styles.tooltipDate}>{formatDateLabel(lbl)}</span>
                      </div>
                      <div className={styles.tooltipContent}>
                        <div className={styles.tooltipStat}>
                          <span className={styles.tooltipLabel}>Signups:</span>
                          <span className={styles.tooltipValue}>{count}</span>
                        </div>
                        {change !== null && (
                          <div className={styles.tooltipStat}>
                            <span className={styles.tooltipLabel}>Change:</span>
                            <span className={`${styles.tooltipChange} ${change >= 0 ? styles.changePositive : styles.changeNegative}`}>
                              {change >= 0 ? '+' : ''}{change}
                            </span>
                          </div>
                        )}
                        <div className={styles.tooltipStat}>
                          <span className={styles.tooltipLabel}>Of Max:</span>
                          <span className={styles.tooltipPercentage}>
                            {maxValue > 0 ? Math.round((count / maxValue) * 100) : 0}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bar Count Display */}
                    <div className={`${styles.barCount} ${isActive ? styles.countActive : ''} ${isMax ? styles.peakCount : ''}`}>
                      {count}
                      {isMax && <span className={styles.crownIcon}>👑</span>}
                    </div>

                    {/* Bar Container */}
                    <div className={styles.barContainer}>
                      <div 
                        className={`${styles.barOuter} ${isMax ? styles.peakBar : ''}`}
                        role="img"
                        aria-label={`${lbl}: ${count} signups`}
                      >
                        <div
                          className={`${styles.barInner} ${styles[gradientClass]} ${isActive ? styles.barActive : ''}`}
                          style={{
                            height: `${heightPx}px`,
                            transitionDelay: `${idx * 50}ms`
                          }}
                        >
                          {/* Bar Pattern */}
                          <div className={styles.barPattern}></div>
                          {/* Bar Shine */}
                          <div className={styles.barShine}></div>
                        </div>
                        
                        {/* Bar Base */}
                        <div className={styles.barBase}></div>
                      </div>
                    </div>

                    {/* Bar Label */}
                    <div className={`${styles.barLabel} ${isActive ? styles.labelActive : ''}`}>
                      <span className={styles.dayLabel}>{dayOfWeek}</span>
                      <span className={styles.dateLabel}>{formatDateLabel(lbl)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Chart Footer */}
            <div className={styles.chartFooter}>
              <div className={styles.chartLegend}>
                <div className={styles.legendItem}>
                  <div className={`${styles.legendColor} ${styles['gradient-purple']}`}></div>
                  <span>High Activity</span>
                </div>
                <div className={styles.legendItem}>
                  <div className={`${styles.legendColor} ${styles['gradient-blue']}`}></div>
                  <span>Medium Activity</span>
                </div>
                <div className={styles.legendItem}>
                  <div className={`${styles.legendColor} ${styles['gradient-green']}`}></div>
                  <span>Low Activity</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Enhanced Debug Panel */}
      {rawRows && (
        <div className={styles.enhancedDebugPanel}>
          <div className={styles.debugHeader}>
            <div className={styles.debugIcon}>🔍</div>
            <h3 className={styles.debugTitle}>Data Diagnostics</h3>
            <button 
              className={styles.debugToggle}
              onClick={() => setRawRows(null)}
            >
              Hide
            </button>
          </div>
          <div className={styles.debugContent}>
            <div className={styles.debugInfo}>
              <div className={styles.debugItem}>
                <span className={styles.debugLabel}>Raw Data Points:</span>
                <span className={styles.debugValue}>{rawRows.length}</span>
              </div>
              <div className={styles.debugItem}>
                <span className={styles.debugLabel}>Time Range:</span>
                <span className={styles.debugValue}>Last 7 days</span>
              </div>
            </div>
            <pre className={styles.debugPre}>{JSON.stringify(rawRows, null, 2)}</pre>
            <div className={styles.debugNote}>
              <span className={styles.noteIcon}>ℹ️</span>
              If all counts are zero, check database timezone settings and created_at timestamps.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Growth;