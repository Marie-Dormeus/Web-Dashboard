"use client";
import React, { useEffect, useState, useMemo } from "react";
import styles from "@/css/dashboard/superadmin/View.module.css";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

const pageDisplaySize = 100; // show 5 users per UI page (never more)

const formatDate = (iso) => {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch (e) {
    return iso;
  }
};

const FILTERS = [
  { key: "recent", label: "Recent (default)" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last_7_days", label: "Last 7 Days" },
  { key: "this_week", label: "This Week" },
  { key: "this_month", label: "This Month" },
  { key: "active_recent", label: "Active (Online)" },
  { key: "verified", label: "Verified" },
  { key: "all", label: "All Users" }
];

export default function View({ isSidebarCollapsed }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const router = useRouter();

  const [users, setUsers] = useState([]); // current fetched page's users (max 5)
  const [totalCount, setTotalCount] = useState(0);
  const [filter, setFilter] = useState("recent");
  const [loading, setLoading] = useState(false);

  // navigation/loading state (new)
  const [navLoading, setNavLoading] = useState(false);

  // pagination UI state
  const [currentPage, setCurrentPage] = useState(1); // 1-based

  // dropdown
  const [showFilter, setShowFilter] = useState(false);

  // detect mobile viewport to limit numeric buttons
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth > 100);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // fetch a page (always using pageDisplaySize as limit)
  const fetchUsers = async ({ filterKey = filter, page = 1 } = {}) => {
    setLoading(true);
    const ok = await refreshAccessToken();
    if (!ok) {
      setLoading(false);
      setUsers([]);
      setTotalCount(0);
      return;
    }

    try {
      const offset = (Math.max(1, page) - 1) * pageDisplaySize;
      const params = new URLSearchParams();
      if (filterKey && filterKey !== "recent") params.set("filter", filterKey);
      params.set("limit", String(pageDisplaySize));
      params.set("offset", String(offset));

      const url = `${API_BASE}/api/analytics/users?${params.toString()}`;
      const res = await fetchWithAuth(url, { method: "GET" });
      if (!res.ok) {
        console.error("Failed to fetch users", res.status);
        setLoading(false);
        return;
      }
      const data = await res.json();

      const mapped = (data.users || []).map(u => ({
        id: u.id,
        phone: u.phoneNumber ?? u.phone_number ?? null,
        username: u.username,
        status: u.isActive ? "Active" : "Inactive",
        joined: u.createdAt || u.created_at || null,
        matches: u.matches ?? 0
      }));

      setUsers(mapped);
      setTotalCount(data.totalCount ?? 0);
      setCurrentPage(page);
    } catch (e) {
      console.error("Error fetching users", e);
      setUsers([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  // initial load: page 1
  useEffect(() => {
    fetchUsers({ filterKey: filter, page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  // page navigation
  const handleGoToPage = async (page) => {
    if (page < 1) return;
    await fetchUsers({ filterKey: filter, page });
  };

  // compute number of pages from totalCount
  const pages = Math.max(1, Math.ceil((totalCount || 0) / pageDisplaySize));

  // compute which numeric page buttons to show
  const pageButtons = useMemo(() => {
    if (!isMobile) {
      return Array.from({ length: pages }, (_, i) => i + 1);
    }
    // mobile: show at most 2 buttons
    if (pages <= 2) return Array.from({ length: pages }, (_, i) => i + 1);
    if (currentPage >= pages) {
      // last page selected -> show last two
      return [pages - 1, pages];
    }
    // otherwise show current and next
    const next = Math.min(pages, currentPage + 1);
    // ensure unique and within bounds
    const arr = Array.from(new Set([currentPage, next])).filter(n => n >= 1 && n <= pages);
    return arr;
  }, [pages, currentPage, isMobile]);

  // UI helpers
  const activeCount = users.filter(u => u.status === "Active").length;

  // NEW: when clicking a user row, show nav loading and navigate to /fyndr/search?q=<username>
  const handleOpenSearchForUser = async (user) => {
    const q = user.username || user.phone || String(user.id || "");
    try {
      setNavLoading(true);
      // push the route (component will likely unmount as next page loads)
      router.push(`/fyndr/search?q=${encodeURIComponent(q)}`);
      // Note: we don't set navLoading=false here because the component will unmount on successful navigation.
      // If push throws, the catch will reset navLoading.
    } catch (err) {
      console.error("Navigation failed", err);
      setNavLoading(false);
    }
  };

  return (
    <div className={`${styles.viewContainer} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      {/* Overlay shown while navigation is in progress */}
      {navLoading && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.28)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "auto"
          }}
        >
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "white",
            padding: "16px 20px",
            borderRadius: 10,
            boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
            minWidth: 220,
            justifyContent: "center"
          }}>
            {/* SVG spinner using animateTransform so no external CSS required */}
            <svg width="28" height="28" viewBox="0 0 50 50" aria-hidden>
              <circle cx="25" cy="25" r="20" fill="none" stroke="#333" strokeWidth="4" strokeOpacity="0.15"></circle>
              <path fill="#333" d="M25 5 A20 20 0 0 1 45 25 L40 25 A15 15 0 0 0 25 10z">
                <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="0.9s" repeatCount="indefinite" />
              </path>
            </svg>
            <div style={{ fontSize: 14, fontWeight:400, color: "#111" }}>
              Opening search...
            </div>
          </div>
        </div>
      )}

      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>Recent Users</h2>
          <div className={styles.headerStats}>
            <div className={styles.statItem}>
              <span className={styles.statNumber}>{totalCount}</span>
              <span className={styles.statLabel}>Total Users</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statNumber}>{activeCount}</span>
              <span className={styles.statLabel}>Active</span>
            </div>
          </div>
        </div>

        <div className={styles.headerActions}>
          <div style={{ position: "relative" }}>
            <button
              className={styles.filterBtn}
              onClick={() => setShowFilter(s => !s)}
              aria-haspopup="true"
              aria-expanded={showFilter}
              disabled={navLoading} // disabled while navigating
            >
              <span>Filter</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z"/>
              </svg>
            </button>

            {showFilter && (
              <div style={{
                position: "absolute",
                right: 0,
                marginTop: 8,
                background: "white",
                boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
                borderRadius: 8,
                zIndex: 40,
                minWidth: 200,
                padding: 8
              }}>
                {FILTERS.map(f => (
                  <div key={f.key} style={{ padding: 8 }}>
                    <button
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 10px",
                        background: f.key === filter ? "#f2e8ff" : "transparent",
                        color: "black",
                        border: "none",
                        cursor: "pointer",
                        borderRadius: 6
                      }}
                      onClick={() => {
                        setFilter(f.key);
                        setShowFilter(false);
                        // fetch page 1 of the selected filter (always 5 items)
                        fetchUsers({ filterKey: f.key, page: 1 });
                      }}
                      disabled={navLoading}
                    >
                      {f.label}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            className={styles.exportBtn}
            onClick={() => {
              // export only currently visible users (max 5)
              const rows = users.map(u => [u.id, u.username, u.phone, u.status, formatDate(u.joined), u.matches].join(","));
              const csv = ["ID,Username,Phone,Status,Joined,Matches", ...rows].join("\n");
              const blob = new Blob([csv], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `users-${filter || "recent"}-page-${currentPage}.csv`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              URL.revokeObjectURL(url);
            }}
            disabled={navLoading}
          >
            Export CSV
          </button>
        </div>
      </div>

      <div
        className={styles.tableWrapper}
        style={{
          // visually indicate disabled state while navLoading
          opacity: navLoading ? 0.55 : 1,
          pointerEvents: navLoading ? "none" : "auto",
          transition: "opacity 120ms ease"
        }}
      >
        <table className={styles.usersTable}>
          <thead>
            <tr>
              <th className={styles.userColumn}><div className={styles.columnHeader}>User</div></th>
              <th className={styles.emailColumn}><div className={styles.columnHeader}>Phone</div></th>
              <th className={styles.statusColumn}><div className={styles.columnHeader}>Status</div></th>
              <th className={styles.joinedColumn}><div className={styles.columnHeader}>Joined</div></th>
              <th className={styles.matchesColumn}><div className={styles.columnHeader}>Matches</div></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 20, textAlign: "center" }}>...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 20, textAlign: "center" }}>No users</td></tr>
            ) : (
              users.map((user, idx) => (
                <tr
                  key={`${user.id}-${idx}`}
                  className={styles.tableRow}
                  onClick={() => handleOpenSearchForUser(user)}
                  style={{ cursor: "pointer" }}
                >
                  <td className={styles.userCell}>
                    <div className={styles.userInfo}>
                      <div
                        className={styles.avatar}
                        style={{ backgroundColor: (() => {
                          const colors = ['#6A0DAD','#8B4513','#A0522D','#CD853F','#D2691E','#8B7355'];
                          const n = (user.username || String(user.id || "")).length;
                          return colors[n % colors.length];
                        })() }}
                      >
                        <span className={styles.avatarInitials}>
                          {(user.username || "U").split(" ").map(p => p[0]).join("").slice(0,2).toUpperCase()}
                        </span>
                      </div>
                      <div className={styles.userDetails}>
                        <span className={styles.userName}>{user.username || "Unknown"}</span>
                        <span className={styles.userId}>ID: {String(user.id ?? "").padStart(3, '0')}</span>
                      </div>
                    </div>
                  </td>
                  <td className={styles.emailCell}>
                    <div className={styles.emailWrapper}>
                      <span className={styles.emailText}>{user.phone}</span>
                    </div>
                  </td>
                  <td className={styles.statusCell}>
                    <span className={`${styles.statusBadge} ${user.status === 'Active' ? styles.statusActive : styles.statusInactive}`}>
                      <span className={styles.statusDot}></span>
                      {user.status}
                    </span>
                  </td>
                  <td className={styles.joinedCell}>
                    <div className={styles.joinedWrapper}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className={styles.calendarIcon}>
                        <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19a2 2 0 002 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/>
                      </svg>
                      {formatDate(user.joined)}
                    </div>
                  </td>
                  <td className={styles.matchesCell}>
                    <div className={styles.matchesWrapper}>
                      <span className={styles.matchesCount}>{user.matches}</span>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.tableFooter}>
        <div className={styles.footerInfo}>
          Showing {users.length} of {totalCount} users
        </div>

        <div className={styles.pagination}>
          <button
            className={styles.paginationBtn}
            onClick={() => handleGoToPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1 || navLoading}
          >
            Previous
          </button>

          {pageButtons.map(p => (
            <button
              key={p}
              className={`${styles.paginationBtn} ${p === currentPage ? styles.active : ""}`}
              onClick={() => handleGoToPage(p)}
              disabled={navLoading}
            >
              {p}
            </button>
          ))}

          <button
            className={styles.paginationBtn}
            onClick={() => handleGoToPage(Math.min(pages, currentPage + 1))}
            disabled={currentPage === pages || navLoading}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
