"use client";
import React, { useEffect, useState, useMemo, useRef } from "react";
import styles from "@/css/dashboard/superadmin/View.module.css";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Photos from "./Photos"; // new photos panel component

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
const pageDisplaySize = 100;
const UPLOADS_BASE = "https://app.fyndr.live/uploads/";

function buildImageCandidates(raw) {
  if (!raw) return [];

  const s = String(raw).trim();
  const candidates = new Set();

  if (s.startsWith("http://") || s.startsWith("https://")) {
    candidates.add(s);
    candidates.add(s.replace(/\s+/g, ""));
  }

  candidates.add(s);

  const trimmedLeading = s.replace(/^\/+/, "");
  if (trimmedLeading) {
    candidates.add(UPLOADS_BASE + trimmedLeading);
    candidates.add(UPLOADS_BASE + encodeURIComponent(trimmedLeading));
    const parts = trimmedLeading.split("/").map(p => encodeURIComponent(p)).join("/");
    candidates.add(UPLOADS_BASE + parts);
  }

  candidates.add(s.replace(/\s+/g, "%20"));
  candidates.add(UPLOADS_BASE + s.replace(/\s+/g, "%20").replace(/^\/+/, ""));
  candidates.add(UPLOADS_BASE + s.replace(/\s+/g, "_").replace(/^\/+/, ""));

  return Array.from(candidates);
}

function Avatar({ username, rawProfile, alt }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [attemptKey, setAttemptKey] = useState(0);

  useEffect(() => {
    setCurrentIdx(0);
    setLoadedSrc(null);
    setAttemptKey(k => k + 1);
  }, [rawProfile]);

  const initials = (username || "U")
    .split(" ")
    .map(p => (p && p[0]) || "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const candidates = useMemo(() => buildImageCandidates(rawProfile), [rawProfile]);
  const currentSrc = candidates.length > 0 && currentIdx < candidates.length ? candidates[currentIdx] : null;

  const handleImgLoad = () => {
    setLoadedSrc(currentSrc);
  };

  const handleImgError = () => {
    if (currentIdx + 1 < candidates.length) {
      setCurrentIdx(i => i + 1);
    } else {
      setLoadedSrc(null);
    }
  };

  return (
    <div className={styles.avatarContainer}>
      <div className={styles.avatar}>
        {!loadedSrc && (
          <div className={styles.avatarInitials}>
            {initials}
          </div>
        )}

        {currentSrc && (
          <img
            key={`${attemptKey}-${currentIdx}`}
            src={currentSrc}
            alt={alt || `${username || "user"} profile`}
            className={styles.profileImg}
            onLoad={handleImgLoad}
            onError={handleImgError}
            style={{ display: loadedSrc === currentSrc ? "block" : "none" }}
          />
        )}
      </div>
    </div>
  );
}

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
  { key: "recent", label: "Recent" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last_7_days", label: "Last 7 Days" },
  { key: "this_week", label: "This Week" },
  { key: "this_month", label: "This Month" },
  { key: "active_recent", label: "Active Users" },
  { key: "verified", label: "Verified" },
  { key: "all", label: "All Users" }
];

export default function View({ isSidebarCollapsed }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const router = useRouter();
  const filterRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [filter, setFilter] = useState("recent");
  const [loading, setLoading] = useState(false);
  const [navLoading, setNavLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilter, setShowFilter] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // NEW: id of user currently being un-verified (for per-row disable)
  const [unverifyProcessingId, setUnverifyProcessingId] = useState(null);

  // Photos panel state
  const [photosOpen, setPhotosOpen] = useState(false);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [photosData, setPhotosData] = useState([]); // array of { photoUrl, fullUrl }
  const [photosOwner, setPhotosOwner] = useState(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setShowFilter(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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

      const mapped = (data.users || []).map(u => {
        const rawProfile = u.profileImageUrl ?? u.profile_image_url ?? null;
        const gender = (u.gender ?? null);
        const verified = u.isVerified ?? u.is_verified ?? u.verified ?? false;
        return {
          id: u.id,
          phone: u.phoneNumber ?? u.phone ?? u.phone_number ?? null,
          username: u.username,
          status: u.isActive ? "Active" : "Inactive",
          joined: u.createdAt || u.created_at || null,
          matches: u.matches ?? 0,
          rawProfile,
          gender,
          verified
        };
      });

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

  useEffect(() => {
    fetchUsers({ filterKey: filter, page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const handleGoToPage = async (page) => {
    if (page < 1) return;
    await fetchUsers({ filterKey: filter, page });
  };

  const pages = Math.max(1, Math.ceil((totalCount || 0) / pageDisplaySize));

  const pageButtons = useMemo(() => {
    const totalVisible = isMobile ? 3 : 5;
    let start = Math.max(1, currentPage - Math.floor(totalVisible / 2));
    let end = Math.min(pages, start + totalVisible - 1);
    
    if (end - start + 1 < totalVisible) {
      start = Math.max(1, end - totalVisible + 1);
    }
    
    const buttons = [];
    if (start > 1) buttons.push(1);
    if (start > 2) buttons.push("...");
    
    for (let i = start; i <= end; i++) {
      buttons.push(i);
    }
    
    if (end < pages - 1) buttons.push("...");
    if (end < pages) buttons.push(pages);
    
    return buttons;
  }, [pages, currentPage, isMobile]);

  const activeCount = users.filter(u => u.status === "Active").length;
  const verifiedCount = users.filter(u => u.verified).length;

  const handleOpenSearchForUser = async (user) => {
    const q = user.username || user.phone || String(user.id || "");
    try {
      setNavLoading(true);
      router.push(`/superadmin/search?q=${encodeURIComponent(q)}`);
    } catch (err) {
      console.error("Navigation failed", err);
      setNavLoading(false);
    }
  };

  // NEW: Un-verify handler
  const handleUnverify = async (userId) => {
    if (!userId) return;
    // set per-row processing id so we can disable the button for that row
    setUnverifyProcessingId(userId);
    try {
      // use the exact URL requested
      const url = `https://app.fyndr.live/api/v1/auth/un-verify/${encodeURIComponent(String(userId))}`;
      // use fetchWithAuth to include auth headers as other calls do
      const res = await fetchWithAuth(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.error("Un-verify failed", res.status, text);
        // minimal feedback
        alert(`Failed to un-verify user ${userId} (status ${res.status})`);
      } else {
        // refresh current page
        await fetchUsers({ filterKey: filter, page: currentPage });
      }
    } catch (err) {
      console.error("Un-verify error", err);
      alert("Error while attempting to un-verify user.");
    } finally {
      setUnverifyProcessingId(null);
    }
  };

  // NEW: fetch photos for a user and open the Photos panel
  const handleSeePhotos = async (user) => {
    if (!user || !user.id) return;
    // prevent row navigation; callers should e.stopPropagation()
    setPhotosLoading(true);
    setPhotosData([]);
    setPhotosOwner(user.username || `ID:${user.id}`);

    const ok = await refreshAccessToken();
    if (!ok) {
      setPhotosLoading(false);
      alert("Not authenticated");
      return;
    }

    try {
      const url = `${API_BASE}/api/analytics/users/${encodeURIComponent(String(user.id))}/photos`;
      const res = await fetchWithAuth(url, { method: "GET" });
      if (!res.ok) {
        console.error("Failed to fetch user photos", res.status);
        setPhotosLoading(false);
        alert("Failed to load photos for user.");
        return;
      }
      const data = await res.json();
      // backend returns { photos: [ { photoUrl, fullUrl } ] }
      let photos = [];
      if (Array.isArray(data.photos)) {
        photos = data.photos.map(p => {
          // ensure fullUrl is present
          const photoUrl = p.photoUrl ?? p.photo_url ?? p.photoURL ?? null;
          const fullUrl = p.fullUrl ?? p.full_url ?? null;
          const builtFull = fullUrl
            || (photoUrl ? (photoUrl.startsWith("http://") || photoUrl.startsWith("https://") ? photoUrl : UPLOADS_BASE + (photoUrl.startsWith("/") ? photoUrl.substring(1) : photoUrl)) : null);
          return { photoUrl, fullUrl: builtFull };
        });
      }
      setPhotosData(photos);
      setPhotosOpen(true);
    } catch (err) {
      console.error("Error loading photos", err);
      alert("Error loading photos");
    } finally {
      setPhotosLoading(false);
    }
  };

  const closePhotos = () => {
    setPhotosOpen(false);
    // keep photosData if you want, but we can clear it
    setTimeout(() => setPhotosData([]), 380); // after animation
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      {navLoading && (
        <div className={styles.loadingOverlay}>
          <div className={styles.loadingModal}>
            <div className={styles.spinner}></div>
            <p className={styles.loadingText}>Loading search...</p>
          </div>
        </div>
      )}

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>Recent Users</h1>
          <p className={styles.subtitle}>Manage and analyze user data</p>
        </div>
        
        <div className={styles.headerRight}>
          <div ref={filterRef} className={styles.filterWrapper}>
            <button 
              className={`${styles.filterButton} ${showFilter ? styles.active : ''}`}
              onClick={() => setShowFilter(s => !s)}
              disabled={navLoading}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M14 2H2L6.5 8.5V13L9.5 14.5V8.5L14 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Filter
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 5L6 8L9 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            
            {showFilter && (
              <div className={styles.filterDropdown}>
                <div className={styles.dropdownHeader}>
                  <span className={styles.dropdownTitle}>Filter by</span>
                </div>
                <div className={styles.filterList}>
                  {FILTERS.map(f => (
                    <button
                      key={f.key}
                      className={`${styles.filterItem} ${f.key === filter ? styles.selected : ''}`}
                      onClick={() => { setFilter(f.key); setShowFilter(false); }}
                      disabled={navLoading}
                    >
                      {f.label}
                      {f.key === filter && (
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M11.6666 3.5L5.24992 9.91667L2.33325 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <button
            className={styles.exportButton}
            onClick={() => {
              const rows = users.map(u => [
                u.id,
                u.username,
                u.phone,
                u.status,
                formatDate(u.joined),
                u.matches,
                u.gender ?? "",
                u.rawProfile ?? "",
                u.verified ? "Yes" : "No"
              ].join(","));
              const csv = ["ID,Username,Phone,Status,Joined,Matches,Gender,ProfileImage,Verified", ...rows].join("\n");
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
            disabled={navLoading || users.length === 0}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M14 10V12.6667C14 13.0203 13.8595 13.3594 13.6095 13.6095C13.3594 13.8595 13.0203 14 12.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M4.66675 6.66667L8.00008 10L11.3334 6.66667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M8 10V2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Export CSV
          </button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{totalCount}</span>
            <span className={styles.statLabel}>Total Users</span>
          </div>
          <div className={styles.statIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 12C14.7614 12 17 9.76142 17 7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7C7 9.76142 9.23858 12 12 12Z" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M20.59 22C20.59 18.13 16.74 15 12 15C7.26 15 3.41 18.13 3.41 22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{activeCount}</span>
            <span className={styles.statLabel}>Active Users</span>
          </div>
          <div className={styles.statIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2Z" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M12 6V12L16 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{verifiedCount}</span>
            <span className={styles.statLabel}>Verified Users (on page)</span>
          </div>
          <div className={styles.statIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 1l3 6 6 1-4.5 4L18 23l-6-3-6 3 .5-6L2 8l6-1L12 1z" stroke="currentColor" strokeWidth="1.0" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{currentPage}</span>
            <span className={styles.statLabel}>Current Page</span>
          </div>
          <div className={styles.statIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M3 5H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M3 12H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M3 19H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
      </div>

      <div className={styles.tableContainer}>
        <div className={styles.tableHeader}>
          <div className={styles.tableTitle}>User List</div>
          <div className={styles.tableInfo}>
            Showing {users.length} of {totalCount} users
          </div>
        </div>
        
        <div className={styles.tableWrapper}>
          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner}></div>
              <p>Loading users...</p>
            </div>
          ) : users.length === 0 ? (
            <div className={styles.emptyState}>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <path d="M24 32C29.5228 32 34 27.5228 34 22C34 16.4772 29.5228 12 24 12C18.4772 12 14 16.4772 14 22C14 27.5228 18.4772 32 24 32Z" stroke="#9CA3AF" strokeWidth="2"/>
                <path d="M4 42C4 34.268 10.268 28 18 28H30C37.732 28 44 34.268 44 42" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round"/>
                <path d="M28 18L32 22L40 14" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <h3>No users found</h3>
              <p>Try adjusting your filter or check back later</p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.userColumn}>User</th>
                  <th className={styles.phoneColumn}>Phone</th>
                  <th className={styles.statusColumn}>Status</th>
                  <th className={styles.genderColumn}>Gender</th>
                  <th className={styles.verifiedColumn}>Verified</th>
                  <th className={styles.dateColumn}>Joined</th>
                  <th className={styles.matchesColumn}>Matches</th>
                  <th className={styles.actionColumn}>Photo Album</th> {/* new column */}
                  <th className={styles.actionColumn}>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, idx) => (
                  <tr 
                    key={`${user.id}-${idx}`} 
                    className={styles.tableRow}
                    onClick={() => handleOpenSearchForUser(user)}
                  >
                    <td className={styles.userCell}>
                      <div className={styles.userInfo}>
                        <Avatar username={user.username} rawProfile={user.rawProfile} alt={user.username} />
                        <div className={styles.userDetails}>
                          <span className={styles.userName}>{user.username || "Unknown"}</span>
                          <span className={styles.userId}>ID: {String(user.id ?? "").padStart(3, '0')}</span>
                        </div>
                      </div>
                    </td>
                    <td className={styles.phoneCell}>
                      <span className={styles.phoneText}>{user.phone}</span>
                    </td>
                    <td className={styles.statusCell}>
                      <div className={`${styles.statusIndicator} ${user.status === 'Active' ? styles.active : styles.inactive}`}>
                        <div className={styles.statusDot}></div>
                        <span>{user.status}</span>
                      </div>
                    </td>
                    <td className={styles.genderCell}>
                      <span className={styles.genderText}>
                        {user.gender || "Not specified"}
                      </span>
                    </td>
                    <td className={styles.verifiedCell}>
                      <span className={`${styles.verifiedBadge} ${user.verified ? styles.verifiedYes : styles.verifiedNo}`}>
                        {user.verified ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className={styles.dateCell}>
                      <div className={styles.dateWrapper}>
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M11.0833 2.33334H2.91667C2.08824 2.33334 1.41667 3.00491 1.41667 3.83334V11.0833C1.41667 11.9118 2.08824 12.5833 2.91667 12.5833H11.0833C11.9118 12.5833 12.5833 11.9118 12.5833 11.0833V3.83334C12.5833 3.00491 11.9118 2.33334 11.0833 2.33334Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M9.91667 1.16666V3.49999" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M4.08333 1.16666V3.49999" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M1.41667 5.83334H12.5833" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        {formatDate(user.joined)}
                      </div>
                    </td>
                    <td className={styles.matchesCell}>
                      <div className={styles.matchesWrapper}>
                        <span className={styles.matchesValue}>{user.matches}</span>
                      </div>
                    </td>

                    {/* Photo Album button */}
                    <td className={styles.actionCell} onClick={(e) => e.stopPropagation()}>
                      <button
                        className={styles.actionButton}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSeePhotos(user);
                        }}
                        disabled={photosLoading || navLoading}
                        title="See Photos"
                      >
                        {photosLoading ? (photosOwner && photosOwner === (user.username || `ID:${user.id}`) ? "Loading..." : "See Photos") : "See Photos"}
                      </button>
                    </td>

                    {/* NEW: Action cell (Un-verify) */}
                    <td className={styles.actionCell} onClick={(e) => e.stopPropagation()}>
                      <button
                        className={styles.actionButton}
                        onClick={() => handleUnverify(user.id)}
                        disabled={unverifyProcessingId === user.id || navLoading}
                        title="Un-verify user"
                      >
                        {unverifyProcessingId === user.id ? "Processing..." : "Un-verify"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        
        {users.length > 0 && (
          <div className={styles.pagination}>
            <button 
              className={`${styles.paginationButton} ${styles.prevButton}`}
              onClick={() => handleGoToPage(currentPage - 1)}
              disabled={currentPage === 1 || navLoading}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M10 4L6 8L10 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Previous
            </button>
            
            <div className={styles.pageNumbers}>
              {pageButtons.map((page, idx) => (
                page === "..." ? (
                  <span key={`ellipsis-${idx}`} className={styles.ellipsis}>...</span>
                ) : (
                  <button
                    key={page}
                    className={`${styles.pageButton} ${page === currentPage ? styles.active : ''}`}
                    onClick={() => handleGoToPage(page)}
                    disabled={navLoading}
                  >
                    {page}
                  </button>
                )
              ))}
            </div>
            
            <button 
              className={`${styles.paginationButton} ${styles.nextButton}`}
              onClick={() => handleGoToPage(currentPage + 1)}
              disabled={currentPage === pages || navLoading}
            >
              Next
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Photos sliding panel */}
      <Photos
        open={photosOpen}
        photos={photosData}
        username={photosOwner}
        onClose={closePhotos}
      />
    </div>
  );
}
