"use client";
import React, { useEffect, useState } from "react";
import styles from '@/css/dashboard/superadmin/serious.module.css';
import { useAuth } from '@/context/AuthContext';

const FILTERS = [
  "Today",
  "Yesterday",
  "Last 7 days",
  "Last 14 days",
  "Last 30 days"
];

const ITEMS_PER_PAGE = 10;

export default function Main({ isSidebarCollapsed }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [filter, setFilter] = useState("Last 7 days");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Phone search: typed input (phoneInput) and applied search (phone)
  const [phoneInput, setPhoneInput] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      setCurrentPage(1);

      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        setLoading(false);
        return;
      }

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
        let url = `${apiBase}/api/badges/serious?filter=${encodeURIComponent(filter)}`;
        if (phone && phone.trim() !== '') {
          url += `&phone=${encodeURIComponent(phone.trim())}`;
        }

        const res = await fetchWithAuth(url, { method: 'GET' });
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`Server returned ${res.status}: ${txt}`);
        }
        const data = await res.json();
        if (!mounted) return;

        setUsers(data.users || []);
        setTotalCount(data.totalCount ?? 0);
        setFilteredCount(data.filteredCount ?? (data.users ? data.users.length : 0));
      } catch (e) {
        console.error("Failed to fetch serious badge users:", e);
        if (mounted) setError(e.message || 'Failed to load');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, [filter, phone, refreshAccessToken, fetchWithAuth]);

  // Pagination calculations
  const totalPages = Math.ceil(users.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, users.length);
  const currentUsers = users.slice(startIndex, endIndex);

  const formatDate = (iso) => {
    if (!iso) return '-';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  };

  const handlePrevious = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const handleNext = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  const handlePageClick = (page) => {
    setCurrentPage(page);
  };

  // Generate visible page numbers
  const getVisiblePages = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    const end = Math.min(totalPages, start + maxVisible - 1);
    
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      {/* Header Section */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.titleSection}>
            <span className={styles.icon}>🎯</span>
            <div>
              <h1 className={styles.title}>Serious Badge Holders</h1>
              <p className={styles.subtitle}>
                Manage and monitor users with active serious badges
              </p>
            </div>
          </div>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>👥</div>
            <div className={styles.statContent}>
              <div className={styles.statLabel}>Total Holders</div>
              <div className={styles.statValue}>{totalCount.toLocaleString()}</div>
            </div>
          </div>

          <div className={styles.filterGroup}>
            <div className={styles.filterLabel}>
              <span className={styles.filterIcon}>⏰</span>
              Time Period
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={styles.select}
            >
              {FILTERS.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          {/* Phone search control (does not change other UI) */}
          <div className={styles.filterGroup}>
            <div className={styles.filterLabel}>
              <span className={styles.filterIcon}>🔎</span>
              Phone Search
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="Enter phone number"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className={styles.select}
                style={{ padding: '8px 10px' }}
              />
              <button
                onClick={() => { setPhone(phoneInput); setCurrentPage(1); }}
                className={styles.retryButton}
                style={{ padding: '8px 12px', margin: 0 }}
              >
                Search
              </button>
              <button
                onClick={() => { setPhoneInput(''); setPhone(''); setCurrentPage(1); }}
                className={styles.retryButton}
                style={{ padding: '8px 12px', margin: 0, background: '#e2e8f0', color: '#2d3748' }}
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>📈</div>
          <div className={styles.summaryContent}>
            <div className={styles.summaryValue}>{filteredCount.toLocaleString()}</div>
            <div className={styles.summaryLabel}>Showing for {filter}</div>
          </div>
        </div>
        
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>📊</div>
          <div className={styles.summaryContent}>
            <div className={styles.summaryValue}>{currentPage}</div>
            <div className={styles.summaryLabel}>Current Page</div>
          </div>
        </div>
        
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>🔢</div>
          <div className={styles.summaryContent}>
            <div className={styles.summaryValue}>{totalPages}</div>
            <div className={styles.summaryLabel}>Total Pages</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.contentCard}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.loadingAnimation}>
              <span className={styles.loadingIcon}>🔄</span>
            </div>
            <div className={styles.loadingText}>
              <div className={styles.loadingTitle}>Loading Badge Holders</div>
              <div className={styles.loadingSubtitle}>Please wait while we fetch the latest data</div>
            </div>
          </div>
        ) : error ? (
          <div className={styles.errorState}>
            <span className={styles.errorIcon}>⚠️</span>
            <div className={styles.errorContent}>
              <div className={styles.errorTitle}>Unable to Load Data</div>
              <div className={styles.errorMessage}>{error}</div>
              <button 
                className={styles.retryButton}
                onClick={() => window.location.reload()}
              >
                🔄 Retry
              </button>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>📭</span>
            <div className={styles.emptyContent}>
              <div className={styles.emptyTitle}>No Badge Holders Found</div>
              <div className={styles.emptySubtitle}>
                There are no serious badge holders for the selected time period.
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className={styles.tableHeader}>
              <div className={styles.tableTitle}>
                <span className={styles.tableIcon}>📋</span>
                Badge Holder Details
              </div>
              <div className={styles.tableStats}>
                Showing {startIndex + 1}-{endIndex} of {users.length.toLocaleString()} users
              </div>
            </div>

            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.th}>
                      <span className={styles.thContent}>
                        <span className={styles.thIcon}>👤</span>
                        Username
                      </span>
                    </th>
                    <th className={styles.th}>
                      <span className={styles.thContent}>
                        <span className={styles.thIcon}>📞</span>
                        Phone Number
                      </span>
                    </th>
                    <th className={styles.th}>
                      <span className={styles.thContent}>
                        <span className={styles.thIcon}>⏰</span>
                        Expiration Date
                      </span>
                    </th>
                    <th className={styles.th}>
                      <span className={styles.thContent}>
                        <span className={styles.thIcon}>🏷️</span>
                        Status
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {currentUsers.map((u, i) => (
                    <tr key={`${u.username ?? 'user'}-${i}`} className={styles.tr}>
                      <td className={styles.td}>
                        <div className={styles.userCell}>
                          <span className={styles.avatar}>👤</span>
                          <span className={styles.username}>{u.username || 'Unknown'}</span>
                        </div>
                      </td>
                      <td className={styles.td}>
                        <div className={styles.phoneCell}>
                          <span className={styles.phoneIcon}>📱</span>
                          {u.phoneNumber || 'Not provided'}
                        </div>
                      </td>
                      <td className={styles.td}>
                        <div className={styles.dateCell}>
                          <span className={styles.dateIcon}>🗓️</span>
                          {formatDate(u.seriousBadgeExpiresAt)}
                        </div>
                      </td>
                      <td className={styles.td}>
                        <div className={styles.statusCell}>
                          <span className={styles.statusBadge}>{u.status ?? '-'}</span>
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
                  Page {currentPage} of {totalPages}
                </div>
                
                <div className={styles.paginationControls}>
                  <button
                    onClick={handlePrevious}
                    disabled={currentPage === 1}
                    className={`${styles.paginationButton} ${styles.prevButton} ${currentPage === 1 ? styles.disabled : ''}`}
                  >
                    <span className={styles.buttonIcon}>◀️</span>
                    Previous
                  </button>

                  <div className={styles.pageNumbers}>
                    {currentPage > 3 && (
                      <>
                        <button
                          onClick={() => handlePageClick(1)}
                          className={styles.pageButton}
                        >
                          1
                        </button>
                        {currentPage > 4 && <span className={styles.pageEllipsis}>⋯</span>}
                      </>
                    )}
                    
                    {getVisiblePages().map(page => (
                      <button
                        key={page}
                        onClick={() => handlePageClick(page)}
                        className={`${styles.pageButton} ${currentPage === page ? styles.active : ''}`}
                      >
                        {page}
                      </button>
                    ))}
                    
                    {currentPage < totalPages - 2 && (
                      <>
                        {currentPage < totalPages - 3 && <span className={styles.pageEllipsis}>⋯</span>}
                        <button
                          onClick={() => handlePageClick(totalPages)}
                          className={styles.pageButton}
                        >
                          {totalPages}
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    onClick={handleNext}
                    disabled={currentPage === totalPages}
                    className={`${styles.paginationButton} ${styles.nextButton} ${currentPage === totalPages ? styles.disabled : ''}`}
                  >
                    Next
                    <span className={styles.buttonIcon}>▶️</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
