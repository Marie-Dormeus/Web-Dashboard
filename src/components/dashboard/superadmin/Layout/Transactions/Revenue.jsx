"use client";
import React, { useState, useEffect } from 'react';
import styles from '@/css/dashboard/superadmin/revenuetrans.module.css';
import { useAuth } from '@/context/AuthContext';

export default function Revenue() {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [animatedValue, setAnimatedValue] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const ok = await refreshAccessToken();
      if (!ok) return;

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
        const res = await fetchWithAuth(`${apiBase}/api/finance/revenue-metrics`, { method: 'GET' });
        if (!res.ok) {
          console.error("Failed to fetch revenue metrics");
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        setMetrics(data);

        // animate current month total (or totalAllTime if missing)
        const toValue = (data.currentMonthTotal ?? data.totalAllTime ?? 0);
        const duration = 1400;
        const steps = 60;
        const stepValue = toValue / steps;
        let currentStep = 0;
        setAnimatedValue(0);
        const timer = setInterval(() => {
          currentStep++;
          setAnimatedValue(stepValue * currentStep);
          if (currentStep >= steps) {
            setAnimatedValue(toValue);
            clearInterval(timer);
          }
        }, duration / steps);

      } catch (e) {
        console.error("Revenue load error", e);
      }
    };

    load();
    return () => { mounted = false; };
  }, [refreshAccessToken, fetchWithAuth]);

  const formatCurrency = (v) =>
    (v ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className={styles.revenueCard}>
      <div className={styles.cardHeader}>
        <div className={styles.headerContent}>
          <div className={styles.iconWrapper}>
            <span className={styles.icon}>💰</span>
            <div className={styles.iconGlow}></div>
          </div>
          <div className={styles.titleSection}>
            <h3 className={styles.title}>Total Revenue</h3>
            <div className={styles.subtitle}>Current Month</div>
          </div>
        </div>
        <div className={styles.statusIndicator}>
          <div className={styles.statusDot}></div>
          <span>Live</span>
        </div>
      </div>

      <div className={styles.amountSection}>
        <div className={styles.amountContainer}>
          <span className={styles.currency}>Ksh</span>
          <div className={styles.amount}>
            {formatCurrency(animatedValue)}
          </div>
        </div>

        <div className={styles.trendIndicator}>
          <span className={styles.trendArrow}>{(metrics && metrics.monthPercentageIncrease >= 0) ? '↗' : '↘'}</span>
          <span className={styles.trendValue}>
            {metrics ? (metrics.monthPercentageIncrease >= 0 ? `+${metrics.monthPercentageIncrease}%` : `${metrics.monthPercentageIncrease}%`) : '—'}
          </span>
          <span className={styles.trendPeriod}>this month</span>
        </div>
      </div>

      <div className={styles.metricsGrid}>
        <div className={styles.metricItem}>
          <div className={styles.metricIcon}>📅</div>
          <div className={styles.metricContent}>
            <div className={styles.metricValue}>
              {metrics ? `Ksh ${formatCurrency(metrics.weeklyAverage)}` : 'Ksh 0.00'}
            </div>
            <div className={styles.metricLabel}>Weekly Avg</div>
          </div>
        </div>

        <div className={styles.metricDivider}></div>

        <div className={styles.metricItem}>
          <div className={styles.metricIcon}>📈</div>
          <div className={styles.metricContent}>
            <div className={styles.metricValue}>
              {metrics ? (metrics.weeklyAverageGrowthPct >= 0 ? `+${metrics.weeklyAverageGrowthPct}%` : `${metrics.weeklyAverageGrowthPct}%`) : '+0%'}
            </div>
            <div className={styles.metricLabel}>Growth</div>
          </div>
        </div>

        <div className={styles.metricDivider}></div>

        <div className={styles.metricItem}>
          <div className={styles.metricIcon}>🎯</div>
          <div className={styles.metricContent}>
            <div className={styles.metricValue}>
              {metrics ? `${metrics.progressToTargetPct}%` : '0%'}
            </div>
            <div className={styles.metricLabel}>Target ({metrics ? `${metrics.targetPercent}%` : '10%'})</div>
          </div>
        </div>
      </div>
    </div>
  );
}
