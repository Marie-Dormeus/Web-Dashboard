"use client";
import React, { useState, useRef, useEffect } from 'react';
import styles from '@/css/dashboard/superadmin/c2b.module.css';
import { useAuth } from '@/context/AuthContext';

const timeFilters = [
  'Today', 'Yesterday', 'Last 3 days', 'Last 7 days',
  'Last 14 days', 'Last 30 days', 'Last 60 days',
  'Last 3 months', 'Last 6 months', 'Last 12 months',
  'Before 12 months'
];

export default function C2B() {
  const { refreshAccessToken, fetchWithAuth } = useAuth();

  // UI state
  const [selectedFilter, setSelectedFilter] = useState('Last 30 days');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const limit = 7; // default per your requirement
  const dropdownRef = useRef(null);
  const [summary, setSummary] = useState({ totalRows: 0, successCount: 0, successAmount: 0 });

  // handle click outside dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // fetch transactions & summary
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const ok = await refreshAccessToken();
      if (!ok) return;

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
        const q = new URLSearchParams();
        q.set('filter', selectedFilter || '');
        q.set('limit', String(limit));
        q.set('page', String(page));
        if (searchTerm && searchTerm.trim().length > 0) {
          q.set('trans_id', searchTerm.trim());
        }
        const url = `${apiBase}/api/finance/c2b-transactions?${q.toString()}`;
        const res = await fetchWithAuth(url, { method: 'GET' });
        if (!res.ok) {
          console.error("Failed loading c2b transactions");
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        // items are rows with id, trans_id, trans_amount, trans_type, processed, updated_at
        setTransactions(data.items || []);
        setTotalRecords(data.total || 0);
      } catch (e) {
        console.error("C2B load error", e);
      }
    };

    // load summary (transactions table)
    const loadSummary = async () => {
      const ok = await refreshAccessToken();
      if (!ok) return;
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
        const res = await fetchWithAuth(`${apiBase}/api/finance/transactions-summary`, { method: 'GET' });
        if (!res.ok) return;
        const s = await res.json();
        setSummary(s || {});
      } catch (e) {
        console.error("Summary load error", e);
      }
    };

    load();
    loadSummary();
    return () => { mounted = false; };
  }, [selectedFilter, page, searchTerm, refreshAccessToken, fetchWithAuth]);

  const handleFilterSelect = (filter) => {
    setSelectedFilter(filter);
    setIsDropdownOpen(false);
    setPage(1);
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));

  // ===== Export CSV & Print =====
  const csvEscape = (val) => {
    if (val === null || val === undefined) return '';
    const s = String(val);
    // If contains quote/comma/newline, wrap in quotes and escape quotes
    if (s.includes('"')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    if (s.includes(',') || s.includes('\n') || s.includes('\r')) {
      return `"${s}"`;
    }
    return s;
  };

  const exportCsv = () => {
    if (!transactions || transactions.length === 0) {
      window.alert('No transactions to export.');
      return;
    }

    // Build headers: use union of keys from first row (keeps it simple)
    const first = transactions[0];
    // choose specific order for clarity (fallback to keys)
    const preferredKeys = ['id', 'trans_id', 'trans_amount', 'trans_type', 'processed', 'created_at', 'updated_at', 'msisdn', 'bill_ref_number'];
    const keys = [];
    preferredKeys.forEach(k => { if (k in first) keys.push(k); });
    Object.keys(first).forEach(k => { if (!keys.includes(k)) keys.push(k); });

    const headerRow = keys.join(',');
    const rows = transactions.map(item => {
      return keys.map(k => csvEscape(item[k])).join(',');
    });

    const csvContent = [headerRow, ...rows].join('\n');

    // open printable window with CSV inside <pre> for readable printing
    const printWindow = window.open('', '_blank', 'noopener,noreferrer');
    if (!printWindow) {
      // fallback: create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transactions_page_${page}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return;
    }

    // sanitize for HTML / preserve CSV monospace
    const escapedCsvForHtml = csvContent
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;');

    printWindow.document.write(`
      <html>
        <head>
          <title>Transactions CSV - Page ${page}</title>
          <style>
            body { font-family: monospace; padding: 20px; white-space: pre; }
            pre { white-space: pre-wrap; word-wrap: break-word; }
            .meta { margin-bottom: 10px; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="meta">Exported transactions (Page ${page}) — ${new Date().toLocaleString()}</div>
          <pre>${escapedCsvForHtml}</pre>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    // give browser a short moment to render before printing
    setTimeout(() => {
      try {
        printWindow.print();
        // optionally close after printing; commented out to let user decide
        // printWindow.close();
      } catch (err) {
        console.error('Print failed', err);
      }
    }, 300);
  };
  // ===== End Export CSV & Print =====

  return (
    <div className={styles.c2bContainer}>
      {/* Header Section */}
      <div className={styles.c2bHeader}>
        <div className={styles.headerMain}>
          <div className={styles.titleSection}>
            <div className={styles.titleIcon}>💼</div>
            <div className={styles.titleContent}>
              <h1 className={styles.mainTitle}>Business Transactions</h1>
              <p className={styles.mainSubtitle}>Manage and monitor all customer transactions</p>
            </div>
          </div>

          <div className={styles.headerStats}>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>📊</div>
              <div className={styles.statInfo}>
                <div className={styles.statNumber}>{summary.totalRows ?? 0}</div>
                <div className={styles.statLabel}>Total</div>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>✅</div>
              <div className={styles.statInfo}>
                <div className={styles.statNumber}>{summary.successCount ?? 0}</div>
                <div className={styles.statLabel}>Success</div>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>💰</div>
              <div className={styles.statInfo}>
                <div className={styles.statNumber}>Ksh { (summary.successAmount ?? 0).toLocaleString() }</div>
                <div className={styles.statLabel}>Amount</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls Section */}
      <div className={styles.controlsSection}>
        <div className={styles.searchContainer}>
          <div className={styles.searchBox}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              type="text"
              placeholder="Search transactions using the trans_id..."
              className={styles.searchInput}
              value={searchTerm}
              onChange={handleSearch}
            />
            {searchTerm && (
              <button
                className={styles.searchClear}
                onClick={() => setSearchTerm('')}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className={styles.filtersContainer}>
          <div className={styles.filterGroup} ref={dropdownRef}>
            <label className={styles.filterLabel}>Time Period</label>
            <button
              className={styles.dropdownButton}
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              <span className={styles.dropdownSelected}>{selectedFilter}</span>
              <span className={`${styles.dropdownArrow} ${isDropdownOpen ? styles.dropdownArrowOpen : ''}`}>
                ▼
              </span>
            </button>

            {isDropdownOpen && (
              <div className={styles.dropdownMenu}>
                <div className={styles.dropdownHeader}>
                  <span>Select Period</span>
                </div>
                {timeFilters.map((filter) => (
                  <div
                    key={filter}
                    className={`${styles.dropdownItem} ${
                      selectedFilter === filter ? styles.dropdownItemActive : ''
                    }`}
                    onClick={() => handleFilterSelect(filter)}
                  >
                    <span className={styles.itemIcon}>⏱️</span>
                    <span className={styles.itemText}>{filter}</span>
                    {selectedFilter === filter && (
                      <span className={styles.checkmark}>✓</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.actionButtons}>
            <button className={styles.actionButton} onClick={exportCsv}>
              <span className={styles.actionIcon}>📥</span>
              Export
            </button>
            <button className={styles.actionButtonPrimary}>
               Transactions
            </button>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className={styles.tableSection}>
        <div className={styles.tableHeader}>
          <div className={styles.tableTitle}>
            <span className={styles.tableIcon}>📋</span>
            Transaction Records
            <span className={styles.tableCount}>{totalRecords} records</span>
          </div>
          <div className={styles.tableSummary}>
            Showing transactions for: <strong>{selectedFilter}</strong>
          </div>
        </div>

        <div className={styles.tableWrapper}>
          <div className={styles.tableContainer}>
            <table className={styles.transactionTable}>
              <thead>
                <tr>
                  <th className={styles.thRef}>Reference</th>
                  <th className={styles.thDate}>Date</th>
                  <th className={styles.thAmount}>Amount</th>
                  <th className={styles.thType}>Type</th>
                  <th className={styles.thMethod}>Method</th>
                  <th className={styles.thStatus}>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction.id} className={styles.tableRow}>
                    <td className={styles.refCell}>
                      <div className={styles.refContent}>
                        <div className={styles.refIcon}>📄</div>
                        <div className={styles.refDetails}>
                          <div className={styles.refNumber}>{transaction.trans_id}</div>
                          <div className={styles.refId}>ID: {transaction.id}</div>
                        </div>
                      </div>
                    </td>

                    <td className={styles.dateCell}>
                      <div className={styles.dateMain}>{transaction.updated_at ? new Date(transaction.updated_at).toLocaleString() : '-'}</div>
                    </td>

                    <td className={styles.amountCell}>
                      <div className={styles.amountMain}>Ksh{(transaction.trans_amount ?? 0).toLocaleString()}</div>
                      <div className={styles.amountFee}>+ Ksh{((transaction.trans_amount ?? 0) * 0.02).toFixed(2)} fee</div>
                    </td>

                    <td>
                      <span className={`${styles.typeBadge} ${
                        (transaction.trans_type || '').toLowerCase().includes('payment') ? styles.typePayment : styles.typeRefund
                      }`}>
                        {(transaction.trans_type || '').toLowerCase().includes('payment') ? '💳 Payment' : (transaction.trans_type || '—')}
                      </span>
                    </td>

                    <td>
                      <div className={styles.methodCell}>
                        <span className={styles.methodIcon}>💳</span>
                        {/* method left as icon placeholder per requirement */}
                      </div>
                    </td>

                    <td>
                      <span className={`${styles.statusBadge} ${
                        transaction.processed === true || String(transaction.processed).toLowerCase() === 'true' ? styles.statusCompleted : styles.statusProcessing
                      }`}>
                        <span className={styles.statusDot}></span>
                        {transaction.processed === true || String(transaction.processed).toLowerCase() === 'true' ? 'Processed' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 20 }}>No transactions</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table Footer */}
        <div className={styles.tableFooter}>
          <div className={styles.footerInfo}>
            Showing {transactions.length} of {totalRecords} transactions
          </div>
          <div className={styles.pagination}>
            <button
              className={styles.pageButton}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <span>←</span>
              Previous
            </button>

            <div className={styles.pageNumbers}>
              <button className={`${styles.pageNumber} ${page === 1 ? styles.pageActive : ''}`} onClick={() => setPage(1)}>1</button>
              {totalPages > 1 && page > 2 && <span className={styles.pageEllipsis}>...</span>}
              {totalPages > 1 && page > 1 && <button className={styles.pageNumber} onClick={() => setPage(page - 1)}>{page - 1}</button>}
              <button className={`${styles.pageNumber} ${styles.pageActive}`}>{page}</button>
              {page < totalPages && <button className={styles.pageNumber} onClick={() => setPage(page + 1)}>{page + 1}</button>}
              {totalPages > page + 1 && <span className={styles.pageEllipsis}>...</span>}
              {totalPages > 1 && <button className={styles.pageNumber} onClick={() => setPage(totalPages)}>{totalPages}</button>}
            </div>

            <button
              className={styles.pageButton}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              Next
              <span>→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
