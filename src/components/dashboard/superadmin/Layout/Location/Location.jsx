"use client";
import React, { useEffect, useState, useRef } from "react";
import styles from "@/css/dashboard/superadmin/Location.module.css";
import { useAuth } from "@/context/AuthContext";

const Location = ({ isSidebarCollapsed }) => {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [phoneQuery, setPhoneQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const safeSetState = (setter) => (...args) => {
    if (mountedRef.current) setter(...args);
  };

  const safeSetLoading = safeSetState(setLoading);
  const safeSetError = safeSetState(setError);
  const safeSetUsers = safeSetState(setUsers);

  const load = async (phone = "") => {
    safeSetError(null);
    safeSetLoading(true);

    try {
      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        safeSetError("Not authenticated");
        return;
      }

      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
      const q = phone ? `?phone=${encodeURIComponent(phone)}` : "";
      const url = `${apiBase}/api/users/locations${q}`;

      const resOrJson = await fetchWithAuth(url, { method: "GET" });

      let data;
      if (resOrJson && typeof resOrJson.ok === "boolean" && typeof resOrJson.json === "function") {
        const resp = resOrJson;
        if (!resp.ok) {
          let txt;
          try {
            txt = await resp.text();
          } catch (e) {
            txt = `HTTP ${resp.status}`;
          }
          throw new Error(`API error: ${resp.status} ${txt}`);
        }
        try {
          data = await resp.json();
        } catch (e) {
          throw new Error("Failed to parse JSON from API response");
        }
      } else {
        data = resOrJson;
      }

      if (!Array.isArray(data)) {
        if (data && Array.isArray(data.users)) {
          data = data.users;
        } else {
          console.warn("Unexpected payload shape from /api/users/locations:", data);
          data = [];
        }
      }

      const normalized = data.map((r) => ({
        id: r.id ?? null,
        username: r.username ?? "-",
        phoneNumber: r.phoneNumber ?? r.phone_number ?? "-",
        latitude: r.latitude == null ? null : Number(r.latitude),
        longitude: r.longitude == null ? null : Number(r.longitude),
        location: r.location ?? r.displayName ?? r.display_name ?? null,
      }));

      safeSetUsers(normalized);
    } catch (err) {
      console.error("Failed loading users with locations:", err);
      safeSetError(err?.message || String(err) || "Failed to load");
    } finally {
      safeSetLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    load(phoneQuery.trim());
  };

  const onClear = () => {
    setPhoneQuery("");
    load("");
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ""}`}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>
            <span className={styles.titleIcon}>📍</span>
            User Locations
          </h1>
          <p className={styles.subtitle}>View and search user geographical data</p>
        </div>

        <form onSubmit={onSearch} className={styles.searchForm}>
          <div className={styles.searchContainer}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              type="search"
              placeholder="Search by phone number..."
              value={phoneQuery}
              onChange={(e) => setPhoneQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>
          <div className={styles.buttonGroup}>
            <button type="submit" className={styles.primaryButton}>
              <span>Search</span>
            </button>
            <button type="button" onClick={onClear} className={styles.secondaryButton}>
              <span>Clear</span>
            </button>
          </div>
        </form>
      </div>

      <div className={styles.content}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.spinner}>⏳</div>
            <p>Loading user locations...</p>
          </div>
        ) : error ? (
          <div className={styles.errorState}>
            <div className={styles.errorIcon}>⚠️</div>
            <h3>Unable to Load Data</h3>
            <p>{error}</p>
            <button onClick={() => load()} className={styles.primaryButton}>
              Try Again
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📭</div>
            <h3>No Users Found</h3>
            <p>No user data matches your current search criteria</p>
            {phoneQuery && (
              <button onClick={onClear} className={styles.primaryButton}>
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <div className={styles.tableHeader}>
              <div className={styles.resultsInfo}>
                <span className={styles.resultsIcon}>👥</span>
                Showing {users.length} user{users.length !== 1 ? 's' : ''}
                {phoneQuery && ` for "${phoneQuery}"`}
              </div>
            </div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>
                    <span className={styles.columnHeader}>
                      <span className={styles.columnIcon}>👤</span>
                      Username
                    </span>
                  </th>
                  <th>
                    <span className={styles.columnHeader}>
                      <span className={styles.columnIcon}>📞</span>
                      Phone
                    </span>
                  </th>
                  <th className={styles.numberColumn}>
                    <span className={styles.columnHeader}>
                      <span className={styles.columnIcon}>🌐</span>
                      Latitude
                    </span>
                  </th>
                  <th className={styles.numberColumn}>
                    <span className={styles.columnHeader}>
                      <span className={styles.columnIcon}>🌐</span>
                      Longitude
                    </span>
                  </th>
                  <th>
                    <span className={styles.columnHeader}>
                      <span className={styles.columnIcon}>🏠</span>
                      Location
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const rowKey = u.id != null ? String(u.id) : `${u.phoneNumber}-${u.username}`;
                  return (
                    <tr key={rowKey} className={styles.tableRow}>
                      <td>
                        <span className={styles.userCell}>
                          <span className={styles.userIcon}>👤</span>
                          {u.username ?? "-"}
                        </span>
                      </td>
                      <td>
                        <span className={styles.phoneCell}>
                          <span className={styles.phoneIcon}>📞</span>
                          {u.phoneNumber ?? "-"}
                        </span>
                      </td>
                      <td className={styles.numberColumn}>
                        {typeof u.latitude === "number" && !Number.isNaN(u.latitude) ? (
                          <span className={styles.coordinate}>{u.latitude.toFixed(6)}</span>
                        ) : (
                          <span className={styles.noData}>—</span>
                        )}
                      </td>
                      <td className={styles.numberColumn}>
                        {typeof u.longitude === "number" && !Number.isNaN(u.longitude) ? (
                          <span className={styles.coordinate}>{u.longitude.toFixed(6)}</span>
                        ) : (
                          <span className={styles.noData}>—</span>
                        )}
                      </td>
                      <td>
                        <span className={styles.locationCell}>
                          <span className={styles.locationIcon}>📍</span>
                          {u.location ?? <span className={styles.noData}>No location data</span>}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Location;