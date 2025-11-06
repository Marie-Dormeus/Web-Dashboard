// components/Search/Wallet.jsx
import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import styles from "./Wallet.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

export default function Wallet({ userId }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) { setWallet(null); return; }
    let mounted = true;
    const load = async () => {
      setLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) { setLoading(false); return; }
      try {
        const url = `${API_BASE}/api/dating/users/${userId}/wallet`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) {
          console.error("Failed to fetch wallet:", res.status);
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        setWallet(data || null);
      } catch (e) {
        console.error("Wallet fetch error", e);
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
        <span className={styles.placeholderIcon}>👤</span>
        <h4>Wallet Overview</h4>
        <p>Select a user to view their wallet details</p>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <span className={styles.icon}>💎</span>
          <div>
            <h3 className={styles.title}>Wallet Balance</h3>
            <p className={styles.subtitle}>
              {wallet ? "💰 Digital currency overview" : (loading ? "🔄 Loading wallet data..." : "❌ No wallet data available")}
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.loadingSpinner}></div>
          <span>🔄 Loading wallet data...</span>
        </div>
      ) : !wallet ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>💳</span>
          <h4>No Wallet Found</h4>
          <p>This user doesn't have a wallet record yet</p>
        </div>
      ) : (
        <div className={styles.walletBody}>
          <div className={styles.row}>
            <div className={styles.label} data-icon="coins">
              Available Balance
            </div>
            <div className={styles.value}>{wallet.actual_coins ?? 0} 🪙</div>
          </div>

          <div className={styles.row}>
            <div className={styles.label} data-icon="pending">
              Pending Commission
            </div>
            <div className={styles.value}>{wallet.pending_commission ?? 0} ⏳</div>
          </div>

          {wallet.last_txn_id && (
            <div className={styles.row}>
              <div className={styles.label} data-icon="txn">
                Last Transaction ID
              </div>
              <div className={styles.value}>📄 #{wallet.last_txn_id}</div>
            </div>
          )}

          {wallet.updated_at && (
            <div className={styles.row}>
              <div className={styles.label} data-icon="updated">
                Last Updated
              </div>
              <div className={styles.value}>
                📅 {new Date(wallet.updated_at).toLocaleString()}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}