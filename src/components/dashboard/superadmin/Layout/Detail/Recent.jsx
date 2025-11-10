"use client";
import React, { useEffect, useState, useRef } from "react";
import styles from "@/css/dashboard/superadmin/Recent.module.css";
import { useAuth } from "@/context/AuthContext"; 

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

const timeAgo = (iso) => {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  const diff = Math.floor((Date.now() - then) / 1000); // seconds
  if (diff < 60) return `${diff} secs ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)} mins ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
  return `${Math.floor(diff / 86400)} days ago`;
};

const Recent = ({ isSidebarCollapsed }) => {
  const { refreshAccessToken, fetchWithAuth } = useAuth();

  const [activities, setActivities] = useState([]); // mapped UI activities
  const [aggregates, setAggregates] = useState({});
  const [loading, setLoading] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  // NEW: button loading state
  const [buttonLoading, setButtonLoading] = useState(false);

  const containerRef = useRef(null);
  const fetchingRef = useRef(false);

  // keep a ref to the latest loadMore to avoid stale closures in interval
  const loadMoreRef = useRef(null);
  const intervalRef = useRef(null);

  // map server Activity -> UI activity object similar to your original sample
  const mapServerToUi = (srv) => {
    return {
      id: srv.id,
      type: srv.type || "Activity",
      contentRaw: srv.message || srv.type || "",
      timeIso: srv.time || null,
      time: srv.time ? timeAgo(srv.time) : "",
      icon:
        srv.icon ||
        (srv.type === "Payment received"
          ? "💰"
          : srv.type && srv.type.toLowerCase().includes("user")
          ? "👤"
          : "💞"),
      status: srv.status || "success",
      priority: srv.priority || "medium",
    };
  };

  // ensure token validity same pattern as Growth: call refreshAccessToken and abort if failed
  const ensureAuth = async () => {
    try {
      const ok = await refreshAccessToken();
      return !!ok;
    } catch (e) {
      return false;
    }
  };

  // load a page of activities (limit param refers to backend per-table limit; backend merges)
  // NOTE: removed the `!hasMore` early-return so polling can still call this function
  const loadMore = async () => {
    if (fetchingRef.current) return; // prevent overlapping calls
    fetchingRef.current = true;
    setLoading(true);

    const authed = await ensureAuth();
    if (!authed) {
      setLoading(false);
      fetchingRef.current = false;
      return;
    }

    try {
      const params = new URLSearchParams();
      params.set("limit", "2"); // backend expects 2 per-table by default
      if (nextCursor) params.set("before", nextCursor);

      const url = `${API_BASE}/api/analytics/activities?${params.toString()}`;
      const res = await fetchWithAuth(url, { method: "GET" });

      if (!res.ok) {
        // if unauthorized / forbidden, stop trying (fetchWithAuth should have attempted refresh)
        if (res.status === 401 || res.status === 403) {
          setHasMore(false);
        }
        setLoading(false);
        fetchingRef.current = false;
        return;
      }

      const data = await res.json();

      // data.activities is array of Activity from backend (time is ISO)
      const srvActs = Array.isArray(data.activities) ? data.activities : [];
      const mapped = srvActs.map(mapServerToUi);

      if (mapped.length > 0) {
        // append preserving order (backend returns newest first)
        setActivities((prev) => [...prev, ...mapped]);
      }

      // set aggregates if present
      if (data.aggregates) setAggregates(data.aggregates);

      // nextCursor handling: backend returns ISO timestamp string for nextCursor or null
      if (data.nextCursor) {
        if (srvActs.length === 0) {
          // backend returned a cursor but no items — keep hasMore false for now
          setHasMore(false);
        } else {
          setNextCursor(data.nextCursor);
          setHasMore(srvActs.length > 0);
        }
      } else {
        // backend indicates no older items right now; we still keep polling in background
        setHasMore(false);
      }
    } catch (e) {
      console.error("Failed to load activities:", e);
      // keep polling; don't permanently disable retries
      setHasMore(false);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  };

  // keep ref pointing to latest loadMore
  useEffect(() => {
    loadMoreRef.current = loadMore;
  }, [loadMore, nextCursor, fetchWithAuth, refreshAccessToken]); // update when dependencies change

  // initial load on mount (same pattern as Growth: wait for token)
  useEffect(() => {
    let mounted = true;
    (async () => {
      const ok = await ensureAuth();
      if (!ok || !mounted) return;
      await loadMore();
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // infinite scroll inside the .activities container (same pattern as your UI expects)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      if (fetchingRef.current || !hasMore) return;
      const { scrollTop, clientHeight, scrollHeight } = el;
      if (scrollTop + clientHeight >= scrollHeight - 120) {
        loadMore();
      }
    };

    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, [hasMore]);

  // Silent background polling: call the API every 60 seconds
  useEffect(() => {
    // do not create multiple intervals
    if (intervalRef.current) clearInterval(intervalRef.current);

    // set interval to call the freshest loadMore via loadMoreRef
    intervalRef.current = setInterval(() => {
      // do not start a new call if one is already in progress
      if (fetchingRef.current) return;
      const fn = loadMoreRef.current;
      if (typeof fn === "function") {
        // call silently; no UI changes beyond appending items if any
        fn().catch((err) => {
          // swallow errors but log for dev
          console.debug("Periodic activities poll error:", err);
        });
      }
    }, 60000); // 60,000 ms = 1 minute

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount

  const getActivityContent = (a) => {
    if (a.contentRaw) return a.contentRaw;
    return a.type;
  };

  const getStatusColor = (status) => {
    const colors = {
      success: "#27ae60",
      warning: "#b41854ff",
      info: "#3498db",
      error: "#700b39ff",
    };
    return colors[status] || "#95a5a6";
  };

  // NEW: handler for the View All button that toggles a local loading state
  const handleViewAll = async () => {
    if (fetchingRef.current) return;
    setButtonLoading(true);
    try {
      await loadMore();
    } catch (err) {
      console.error("View All load failed:", err);
    } finally {
      setButtonLoading(false);
    }
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ""}`}>
      <div className={styles.header}>
        <h2 className={styles.title}>Recent Activity</h2>
        <div className={styles.activityCount}>
          <span className={styles.count}>{activities.length}</span>
          <span>Activities</span>
        </div>
      </div>

      <div className={styles.activities} ref={containerRef}>
        {activities.map((activity, idx) => (
          <div
            key={`${activity.id}-${idx}`}
            className={`${styles.activityItem} ${styles[activity.priority]}`}
            style={{ borderLeftColor: getStatusColor(activity.status) }}
          >
            <div className={styles.activityIcon} style={{ backgroundColor: `${getStatusColor(activity.status)}15` }}>
              {activity.icon}
            </div>
            <div className={styles.activityContent}>
              <div className={styles.activityHeader}>
                <span className={styles.activityType}>{activity.type}</span>
                <span className={styles.statusDot} style={{ backgroundColor: getStatusColor(activity.status) }} />
              </div>
              <div className={styles.activityDescription}>{getActivityContent(activity)}</div>
              <div className={styles.activityTime}>{activity.time}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ textAlign: "center", padding: 12, color: "#6A0DAD" }}>Loading...</div>
        )}

        {!hasMore && !loading && activities.length === 0 && (
          <div style={{ textAlign: "center", padding: 12, color: "#a1887f" }}>No recent activity</div>
        )}
      </div>

      <div className={styles.footer}>
        <button
          className={styles.viewAllButton}
          onClick={handleViewAll}
          disabled={fetchingRef.current || buttonLoading}
          aria-busy={buttonLoading}
        >
          {buttonLoading ? (
            <>
              <span>Loading...</span>
              <span className={styles.buttonIcon} style={{ marginLeft: 8 }}>⏳</span>
            </>
          ) : (
            <>
              <span>View All Activity</span>
              <span className={styles.buttonIcon}>→</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Recent;
