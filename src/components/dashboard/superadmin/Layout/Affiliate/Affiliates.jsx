"use client";
import React, { useEffect, useState } from 'react';
import styles from '@/css/dashboard/superadmin/affiliate.module.css';
import { useAuth } from '@/context/AuthContext';
import AffiliatesData from './AffiliatesData'; // adjust path if necessary

const PERIODS = [
  { value: 'Today', label: 'Today' },
  { value: 'Yesterday', label: 'Yesterday' },
  { value: 'Last 7 Days', label: 'Last 7 Days' },
  { value: 'Last 14 days', label: 'Last 14 days' },
  { value: 'Last 30 Days', label: 'Last 30 Days' },
  { value: 'Last 60 Days', label: 'Last 60 Days' },
  { value: 'Last 90 Days', label: 'Last 90 Days' },
  { value: 'Last 6 Months', label: 'Last 6 Months' },
  { value: 'Last 12 Months', label: 'Last 12 Months' },
  { value: 'Last Year', label: 'Last Year' }
];

export default function Affiliates() {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState('Last 7 Days');
  const [summaryData, setSummaryData] = useState({
    totalActualCoins: 0,
    totalPendingCoins: 0
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadSummary = async () => {
      setLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) {
        setLoading(false);
        return;
      }
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
        const url = `${API_BASE}/api/affiliate/summary?filter=${encodeURIComponent(selectedPeriod)}`;
        const res = await fetchWithAuth(url, { method: 'GET' });
        if (!res.ok) {
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        setSummaryData({
          totalActualCoins: data.totalActualCoins ?? 0,
          totalPendingCoins: data.totalPendingCoins ?? 0
        });
      } catch (err) {
        console.error("Failed to fetch affiliate summary", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadSummary();
    return () => { mounted = false; };
  }, [selectedPeriod, refreshAccessToken, fetchWithAuth]);

  const formatNumber = (n) => {
    if (typeof n !== 'number' && typeof n !== 'bigint') return '0';
    return Number(n).toLocaleString();
  };

  return (
    <div className={styles.affiliatesContainer}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          <span className={styles.titleIcon}>👥</span>
          Affiliates Overview
        </h1>
        <div className={styles.filterSection}>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className={styles.periodSelect}
          >
            {PERIODS.map(p => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.summaryCards}>
        <div className={`${styles.card} ${styles.cardPrimary}`}>
          <div className={styles.cardIcon}>
            <span className={styles.icon}>💰</span>
          </div>
          <div className={styles.cardContent}>
            <h3 className={styles.cardTitle}>Total Actual Coins</h3>
            <p className={styles.cardValue}>{loading ? 'Loading...' : formatNumber(summaryData.totalActualCoins)}</p>
            <span className={styles.cardSubtitle}>
              <span className={styles.trendIcon}>📈</span>
              Period total
            </span>
          </div>
          <div className={styles.cardGlow}></div>
        </div>

        <div className={`${styles.card} ${styles.cardSecondary}`}>
          <div className={styles.cardIcon}>
            <span className={styles.icon}>⏳</span>
          </div>
          <div className={styles.cardContent}>
            <h3 className={styles.cardTitle}>Total Pending Coins</h3>
            <p className={styles.cardValue}>{loading ? 'Loading...' : formatNumber(summaryData.totalPendingCoins)}</p>
            <span className={styles.cardSubtitle}>
              <span className={styles.trendIcon}>🕒</span>
              Awaiting clearance
            </span>
          </div>
          <div className={styles.cardGlow}></div>
        </div>
      </div>

      {/* Pass selectedPeriod to the data table so the same dropdown filters both */}
      <AffiliatesData filter={selectedPeriod} />
    </div>
  );
}
