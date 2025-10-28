"use client";
import React, { useEffect, useState } from 'react';
import styles from '@/css/dashboard/superadmin/affiliatesData.module.css';
import { useAuth } from '@/context/AuthContext';

export default function AffiliatesData({ filter }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [size] = useState(10);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // whenever filter changes reset page to 1
    setCurrentPage(1);
  }, [filter]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) {
        setLoading(false);
        return;
      }
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
        const url = `${API_BASE}/api/affiliate/list?filter=${encodeURIComponent(filter)}&page=${currentPage}&size=${size}`;
        const res = await fetchWithAuth(url, { method: 'GET' });
        if (!res.ok) {
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        setRows(data.rows || []);
        setTotal(data.total || 0);
      } catch (err) {
        console.error("Failed to fetch affiliates list", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [filter, currentPage, size, refreshAccessToken, fetchWithAuth]);

  const totalPages = Math.max(1, Math.ceil(total / size));

  const formatDate = (isoInstant) => {
    if (!isoInstant) return '';
    // createdAt from backend is an ISO string? If backend returns Instant -> JSON will be ISO string
    try {
      const d = new Date(isoInstant);
      return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
      return String(isoInstant);
    }
  };

  const formatNumber = (n) => {
    return Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 0 });
  };

  const exportCsv = () => {
    if (!rows || rows.length === 0) return;
    const csvRows = [];
    const headers = ['Wallet ID', 'User ID', 'Username', 'Actual Coins', 'Pending Commission', 'Created At'];
    csvRows.push(headers.join(','));
    rows.forEach(r => {
      const row = [
        r.id,
        r.userId,
        `"${(r.username || '').replace(/"/g, '""')}"`,
        r.actualCoins,
        r.pendingCommission,
        formatDate(r.createdAt)
      ];
      csvRows.push(row.join(','));
    });
    const csv = csvRows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `affiliates_${filter.replace(/\s+/g,'_')}_page${currentPage}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.tableContainer}>
      <div className={styles.tableHeader}>
        <h2 className={styles.tableTitle}>
          <span className={styles.tableIcon}>📊</span>
          Affiliates Data
        </h2>
        <div className={styles.tableActions}>
          <button className={styles.exportButton} onClick={exportCsv} disabled={rows.length === 0}>
            <span className={styles.exportIcon}>📥</span>
            Export CSV
          </button>
        </div>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead className={styles.tableHead}>
            <tr>
              <th className={styles.th}>Username</th>
              <th className={styles.th}>Actual Coins</th>
              <th className={styles.th}>Pending Commission</th>
              <th className={styles.th}>Created At</th>
              <th className={styles.th}>Wallet ID</th>
            </tr>
          </thead>
          <tbody className={styles.tableBody}>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 20 }}>Loading...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 20 }}>No records</td></tr>
            ) : rows.map((r, idx) => (
              <tr key={r.id} className={styles.tr} style={{ animationDelay: `${idx * 0.02}s` }}>
                <td className={styles.td}>
                  <div className={styles.userCell}>
                    <div className={styles.avatar}>
                      {(r.username || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div className={styles.userInfo}>
                      <span className={styles.username}>{r.username || '—'}</span>
                      <span className={styles.userId}>ID: {r.userId}</span>
                    </div>
                  </div>
                </td>
                <td className={styles.td}>
                  <div className={styles.coinCell}>
                    <span className={styles.coinIcon}>🪙</span>
                    <span className={styles.coinValue}>{formatNumber(r.actualCoins)}</span>
                  </div>
                </td>
                <td className={styles.td}>
                  <div className={styles.pendingCell}>
                    <span className={styles.pendingIcon}>⏰</span>
                    <span className={styles.pendingValue}>{formatNumber(r.pendingCommission)}</span>
                  </div>
                </td>
                <td className={styles.td}>
                  <div className={styles.dateCell}>
                    <span className={styles.dateIcon}>📅</span>
                    <span className={styles.date}>{formatDate(r.createdAt)}</span>
                  </div>
                </td>
                <td className={styles.td}>
                  <div className={styles.walletIdCell}>
                    #{r.id}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className={styles.pagination}>
        <button
          disabled={currentPage === 1}
          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          className={styles.paginationButton}
        >
          ⬅ Previous
        </button>

        <div className={styles.pageNumbers}>
          <span>Page {currentPage} of {totalPages}</span>
        </div>

        <button
          disabled={currentPage === totalPages}
          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          className={styles.paginationButton}
        >
          Next ➡
        </button>
      </div>
    </div>
  );
}
