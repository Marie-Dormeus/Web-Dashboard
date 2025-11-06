"use client";
import React, { useEffect, useState } from "react";
import styles from "@/css/dashboard/superadmin/c2b.module.css";
import { useAuth } from "@/context/AuthContext";

export default function C2B({ filter }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const ok = await refreshAccessToken();
        if (!ok) { setLoading(false); setTotal(null); return; }
        const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        const url = `${base}/api/finance/c2b-total?filter=${encodeURIComponent(filter)}`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) {
          setTotal(null);
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        setTotal(data.total ?? 0);
      } catch (e) {
        console.error("C2B load error", e);
        setTotal(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [filter, refreshAccessToken, fetchWithAuth]);

  const fmtKES = (v) => {
    try {
      const n = Number(v ?? 0);
      return n.toLocaleString("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 2 });
    } catch {
      return `KES ${v}`;
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.cardInner}>
        <div className={styles.header}>
          <div className={styles.iconWrapper}>
            <span className={styles.icon}>💳</span>
          </div>
          <div className={styles.titleSection}>
            <div className={styles.label}> Revenue</div>
            <div className={styles.filter}>{filter}</div>
          </div>
        </div>
        
        <div className={styles.amountSection}>
          <div className={styles.amount}>
            {loading ? (
              <div className={styles.loading}>
                <div className={styles.loadingSpinner}></div>
                <div className={styles.loadingText}>
                  <div>...</div>
                  <div className={styles.loadingSub}>Processing transaction data</div>
                </div>
              </div>
            ) : total === null ? (
              <span className={styles.error}>—</span>
            ) : (
              <span className={styles.amountValue}>{fmtKES(total)}</span>
            )}
          </div>
          <div className={styles.trend}>
            <span className={styles.trendIcon}>📈</span>
            <span>Total transactions completed</span>
          </div>
        </div>
        
        <div className={styles.footer}>
          <span className={styles.infoIcon}>ℹ️</span>
          <span className={styles.info}>Sum of trans_amount in c2b_transactions • Real-time data</span>
        </div>
      </div>
    </div>
  );
}