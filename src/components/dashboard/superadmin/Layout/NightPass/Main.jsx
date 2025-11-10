"use client";
import React, { useEffect, useState } from "react";
import styles from "@/css/dashboard/superadmin/Maintable.module.css";
import { useAuth } from "@/context/AuthContext";

const FILTERS = [
  "Today",
  "Yesterday",
  "Last 7 Days",
  "Last 14 days",
  "Last 30 Days"
];

export default function Main({ isSidebarCollapsed }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [filter, setFilter] = useState("Last 7 Days");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      setCurrentPage(1);

      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        setLoading(false);
        setUsers([]);
        return;
      }

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        const url = `${apiBase}/api/nightpass?filter=${encodeURIComponent(filter)}`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`Server returned ${res.status}: ${txt}`);
        }
        const data = await res.json();
        if (!mounted) return;
        setUsers(data.users || []);
        setTotalCount(data.totalCount || 0);
      } catch (e) {
        console.error("Failed to fetch night pass users:", e);
        if (mounted) setError("Failed to load data");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, [filter, refreshAccessToken, fetchWithAuth]);

  // Calculate pagination
  const totalPages = Math.ceil(users.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentUsers = users.slice(startIndex, startIndex + itemsPerPage);

  const formatInstant = (isoString) => {
    if (!isoString) return "-";
    try {
      const dt = new Date(isoString);
      return dt.toLocaleString();
    } catch {
      return isoString;
    }
  };

  const handlePrevious = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const handleNext = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  const goToPage = (page) => {
    setCurrentPage(page);
  };

  const getVisiblePages = () => {
    const pages = [];
    const showPages = 5;
    let start = Math.max(1, currentPage - Math.floor(showPages / 2));
    let end = Math.min(totalPages, start + showPages - 1);
    
    if (end - start + 1 < showPages) {
      start = Math.max(1, end - showPages + 1);
    }
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.collapsed : ""}`}>
      {/* Header Section */}
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.titleSection}>
            <div className={styles.titleWrapper}>
              <span className={styles.titleIcon}>🌙</span>
              <div>
                <h1 className={styles.title}>Night Pass Management</h1>
                <p className={styles.subtitle}>Monitor and manage night pass holders</p>
              </div>
            </div>
          </div>

          <div className={styles.controlsSection}>
            <div className={styles.statsCard}>
              <div className={styles.statsContent}>
                <span className={styles.statsIcon}>👥</span>
                <div className={styles.statsText}>
                  <span className={styles.statsLabel}>Active Passes</span>
                  <span className={styles.statsValue}>{totalCount}</span>
                </div>
              </div>
            </div>

            <div className={styles.filterWrapper}>
              <div className={styles.filterLabel}>
                <span className={styles.filterIcon}>⏱️</span>
                Filter by
              </div>
              <select
                className={styles.select}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {FILTERS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.mainContent}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.loadingContent}>
              <div className={styles.loadingSpinner}>⏳</div>
              <div className={styles.loadingText}>
                <p className={styles.loadingMessage}>Loading night pass data</p>
                <p className={styles.loadingSubtitle}>Please wait while we fetch the latest information</p>
              </div>
            </div>
          </div>
        ) : error ? (
          <div className={styles.errorState}>
            <div className={styles.errorContent}>
              <div className={styles.errorIcon}>⚠️</div>
              <div className={styles.errorText}>
                <p className={styles.errorMessage}>Unable to load data</p>
                <p className={styles.errorSubtitle}>{error}</p>
              </div>
              <button 
                className={styles.retryButton}
                onClick={() => window.location.reload()}
              >
                <span>🔄</span>
                Refresh Page
              </button>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyContent}>
              <div className={styles.emptyIcon}>📭</div>
              <div className={styles.emptyText}>
                <p className={styles.emptyMessage}>No pass holders found</p>
                <p className={styles.emptySubtitle}>Try adjusting your filter settings</p>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.tableSection}>
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead className={styles.tableHeader}>
                  <tr>
                    <th className={styles.tableHeaderCell}>
                      <div className={styles.headerCellContent}>
                        <span className={styles.headerIcon}>👤</span>
                        Username
                      </div>
                    </th>
                    <th className={styles.tableHeaderCell}>
                      <div className={styles.headerCellContent}>
                        <span className={styles.headerIcon}>📞</span>
                        Phone Number
                      </div>
                    </th>
                    <th className={styles.tableHeaderCell}>
                      <div className={styles.headerCellContent}>
                        <span className={styles.headerIcon}>🕒</span>
                        Expires At
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className={styles.tableBody}>
                  {currentUsers.map((u, idx) => (
                    <tr key={`${u.username}-${idx}`} className={styles.tableRow}>
                      <td className={styles.tableCell}>
                        <div className={styles.cellContent}>
                          <span className={styles.userAvatar}>👤</span>
                          <span className={styles.userText}>{u.username || "—"}</span>
                        </div>
                      </td>
                      <td className={styles.tableCell}>
                        <div className={styles.cellContent}>
                          <span className={styles.phoneIcon}>📱</span>
                          <span className={styles.phoneText}>{u.phoneNumber || "—"}</span>
                        </div>
                      </td>
                      <td className={styles.tableCell}>
                        <div className={styles.cellContent}>
                          <span className={styles.dateIcon}>📅</span>
                          <span className={styles.dateText}>{formatInstant(u.nightPassExpiresAt)}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className={styles.pagination}>
                <div className={styles.paginationInfo}>
                  <span className={styles.pageStats}>
                    Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, users.length)} of {users.length} entries
                  </span>
                </div>

                <div className={styles.paginationControls}>
                  <button
                    className={`${styles.paginationButton} ${currentPage === 1 ? styles.paginationButtonDisabled : ''}`}
                    onClick={handlePrevious}
                    disabled={currentPage === 1}
                  >
                    <span>‹</span>
                    Previous
                  </button>

                  <div className={styles.pageNumbers}>
                    {getVisiblePages().map(page => (
                      <button
                        key={page}
                        className={`${styles.pageButton} ${currentPage === page ? styles.pageButtonActive : ''}`}
                        onClick={() => goToPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                  </div>

                  <button
                    className={`${styles.paginationButton} ${currentPage === totalPages ? styles.paginationButtonDisabled : ''}`}
                    onClick={handleNext}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <span>›</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}