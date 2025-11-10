// components/Search/Transactions.jsx
import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import styles from "./Transactions.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

export default function Transactions({ userId }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [transactions, setTransactions] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) { setTransactions(null); return; }
    let mounted = true;
    const load = async () => {
      setLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) return;
      try {
        const url = `${API_BASE}/api/dating/users/${userId}/transactions`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setTransactions(data || []);
      } catch (e) { console.error(e); }
      finally { if (mounted) setLoading(false); }
    };
    load();
    return () => { mounted = false; };
  }, [userId, refreshAccessToken, fetchWithAuth]);

  if (!userId) {
    return (
      <div className={styles.placeholder}>
        <span className={styles.placeholderIcon}>💳</span>
        <h4>Transaction History</h4>
        <p>Select a user to view their transaction history</p>
      </div>
    );
  }

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return '#4CAF50';
      case 'pending': return '#FF9800';
      case 'failed': return '#F44336';
      default: return '#9e9e9e';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': return '✅';
      case 'pending': return '⏳';
      case 'failed': return '❌';
      default: return '❓';
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <span className={styles.icon}>💳</span>
          <div>
            <h3 className={styles.title}>Transaction History</h3>
            <p className={styles.subtitle}>
              {transactions ? `${transactions.length} transactions` : 'Loading...'}
            </p>
          </div>
        </div>
        <div className={styles.actions}>
          <button className={styles.actionBtn}>
            <span>📥</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.loadingSpinner}></div>
          <span>Loading transactions...</span>
        </div>
      ) : !transactions || transactions.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>💸</span>
          <h4>No Transactions</h4>
          <p>This user has no transaction history</p>
        </div>
      ) : (
        <div className={styles.transactionsList}>
          {transactions.map((t, index) => (
            <div key={t.id || index} className={styles.transactionItem}>
              <div className={styles.transactionIcon}>
                <span>💰</span>
              </div>
              
              <div className={styles.transactionDetails}>
                <div className={styles.transactionMain}>
                  <div className={styles.transactionId}>
                    {t.tran_ref || t.mpesa_transaction_code || `#${t.id}`}
                  </div>
                  <div className={styles.transactionAmount}>
                    {t.amount} {t.currency}
                  </div>
                </div>
                
                <div className={styles.transactionMeta}>
                  <div className={styles.transactionDate}>
                    {t.created_at ? new Date(t.created_at).toLocaleDateString() : 'N/A'}
                  </div>
                  <div 
                    className={styles.transactionStatus}
                    style={{ color: getStatusColor(t.status) }}
                  >
                    <span className={styles.statusIcon}>
                      {getStatusIcon(t.status)}
                    </span>
                    {t.status}
                  </div>
                </div>
              </div>
              
              <div className={styles.transactionArrow}>
                <span>→</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}