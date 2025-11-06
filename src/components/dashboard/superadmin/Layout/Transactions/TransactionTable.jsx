"use client";
import React, { useEffect, useState, useMemo } from "react";
import styles from "@/css/dashboard/superadmin/TransactionTable.module.css";
import { useAuth } from "@/context/AuthContext";

export default function TransactionTable({ filter }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const ok = await refreshAccessToken();
        if (!ok) { setLoading(false); return; }
        const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        const url = `${base}/api/finance/transactions/list?filter=${encodeURIComponent(filter)}&limit=500`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) {
          setRows([]);
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        setRows(Array.isArray(data.rows) ? data.rows : []);
        setCurrentPage(1);
      } catch (e) {
        console.error("TransactionTable load error", e);
        setRows([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [filter, refreshAccessToken, fetchWithAuth]);

  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    return rows.slice(startIndex, endIndex);
  }, [rows, currentPage]);

  const totalPages = Math.ceil(rows.length / rowsPerPage);

  const fmtKES = (v) => {
    try {
      const n = Number(v ?? 0);
      return n.toLocaleString("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 2 });
    } catch {
      return `KES ${v}`;
    }
  };

  const fmtDate = (v) => {
    try {
      const d = new Date(v);
      if (isNaN(d.getTime())) return "";
      return d.toLocaleDateString('en-KE', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return v;
    }
  };

  const handlePrevious = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const handleNext = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  const getStatusColor = (status) => {
    const statusMap = {
      'COMPLETED': '#10b981',
      'PENDING': '#f59e0b',
      'FAILED': '#ef4444',
      'CANCELLED': '#6b7280'
    };
    return statusMap[status] || '#6b7280';
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h3 className={styles.title}>💳 Transaction History</h3>
          <p className={styles.sub}>Completed transactions with status "COMPLETED" • Real-time updates</p>
        </div>
        <div className={styles.summary}>
          <span className={styles.totalCount}>📋 Total: {rows.length} transactions</span>
          <span className={styles.pageInfo}>
            📄 Page {currentPage} of {totalPages} • {rowsPerPage} per page
          </span>
        </div>
      </div>

      <div className={styles.tableContainer}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.th}>
                  <span className={styles.thContent}>
                    🔖 Bill Ref
                  </span>
                </th>
                <th className={styles.th}>
                  <span className={styles.thContent}>
                    💻 Method
                  </span>
                </th>
                <th className={styles.th}>
                  <span className={styles.thContent}>
                    📅 Date & Time
                  </span>
                </th>
                <th className={styles.th}>
                  <span className={styles.thContent}>
                    💰 Amount
                  </span>
                </th>
                <th className={styles.th}>
                  <span className={styles.thContent}>
                    📱 Phone
                  </span>
                </th>
                <th className={styles.th}>
                  <span className={styles.thContent}>
                    👤 Username
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className={styles.loadingRow}>
                    <div className={styles.loadingSpinner}>
                      <div className={styles.spinner}></div>
                      <div>Loading transactions...</div>
                      <div className={styles.loadingSub}>Fetching latest data</div>
                    </div>
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan="6" className={styles.emptyRow}>
                    <div className={styles.emptyState}>
                      <span className={styles.emptyIcon}>📭</span>
                      <div className={styles.emptyTitle}>No transactions found</div>
                      <div className={styles.emptySub}>Try selecting a different date range or check your filters</div>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRows.map((r, idx) => (
                  <tr key={idx} className={styles.tableRow}>
                    <td className={styles.td}>
                      <span className={styles.refNumber}>{r.tran_bill_ref ?? "—"}</span>
                    </td>
                    <td className={styles.td}>
                      <span 
                        className={styles.methodBadge}
                        style={{ 
                          backgroundColor: `${getStatusColor(r.payment_method)}15`,
                          color: getStatusColor(r.payment_method),
                          border: `1px solid ${getStatusColor(r.payment_method)}30`
                        }}
                      >
                        {r.payment_method ?? "—"}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.date}>{fmtDate(r.created_at)}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.amount}>{fmtKES(r.amount)}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.phone}>{r.phone_number ?? "—"}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.username}>{r.username ?? "—"}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {!loading && rows.length > 0 && (
          <div className={styles.pagination}>
            <button 
              className={`${styles.paginationBtn} ${styles.prev} ${currentPage === 1 ? styles.disabled : ''}`}
              onClick={handlePrevious}
              disabled={currentPage === 1}
            >
              <span className={styles.paginationIcon}>◀</span>
              Previous
            </button>
            
            <div className={styles.pageNumbers}>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(page => 
                  page === 1 || 
                  page === totalPages || 
                  Math.abs(page - currentPage) <= 1
                )
                .map((page, index, array) => {
                  const showEllipsis = index < array.length - 1 && array[index + 1] - page > 1;
                  return (
                    <React.Fragment key={page}>
                      <button
                        className={`${styles.pageBtn} ${currentPage === page ? styles.active : ''}`}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                      {showEllipsis && <span className={styles.ellipsis}>⋯</span>}
                    </React.Fragment>
                  );
                })}
            </div>

            <button 
              className={`${styles.paginationBtn} ${styles.next} ${currentPage === totalPages ? styles.disabled : ''}`}
              onClick={handleNext}
              disabled={currentPage === totalPages}
            >
              Next
              <span className={styles.paginationIcon}>▶</span>
            </button>
          </div>
        )}
      </div>

      {!loading && rows.length > 0 && (
        <div className={styles.footer}>
          <span className={styles.footerIcon}>ℹ️</span>
          <span className={styles.footerText}>
            Showing {((currentPage - 1) * rowsPerPage) + 1}-{Math.min(currentPage * rowsPerPage, rows.length)} of {rows.length} transactions • Filter: {filter}
          </span>
        </div>
      )}
    </div>
  );
}