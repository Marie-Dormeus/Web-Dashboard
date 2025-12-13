// StatCardOne.js
"use client";
import React, { useEffect, useState, useMemo } from "react";
import styles from "./StatCardOne.module.css";
import { useAuth } from "@/context/AuthContext";

const StatCardOne = () => {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      
      const authOk = await refreshAccessToken();
      if (!authOk) {
        if (mounted) {
          setError("Authentication required");
          setLoading(false);
        }
        return;
      }

      try {
        const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
        const response = await fetchWithAuth(`${apiBase}/api/reports/growth`);
        
        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }
        
        const json = await response.json();
        if (mounted) {
          setData({
            labels: json.labels || [],
            counts: json.counts || []
          });
        }
      } catch (err) {
        console.error("Growth data error:", err);
        if (mounted) {
          setError(err.message || "Failed to load growth data");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => { mounted = false; };
  }, [refreshAccessToken, fetchWithAuth]);

  const summary = useMemo(() => {
    if (!data.counts || data.counts.length === 0) {
      return { total: 0, average: 0, trend: 0 };
    }
    
    const total = data.counts.reduce((sum, count) => sum + count, 0);
    const average = Math.round(total / data.counts.length);
    const trend = data.counts.length > 1 
      ? data.counts[data.counts.length - 1] - data.counts[data.counts.length - 2]
      : 0;
    
    return { total, average, trend };
  }, [data]);

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>User Growth</h3>
          <div className={styles.loadingState}>
            <div className={styles.spinner}></div>
            <span>Loading data...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>User Growth</h3>
        </div>
        <div className={styles.errorState}>
          <span className={styles.errorIcon}>⚠️</span>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <span className={styles.titleIcon}>📈</span>
          <div>
            <h3 className={styles.title}>User Growth</h3>
            <p className={styles.subtitle}>Monthly signups (last 8 months)</p>
          </div>
        </div>
        
        <div className={styles.summarySection}>
          <div className={styles.summaryCard}>
            <span className={styles.summaryIcon}>👥</span>
            <div>
              <p className={styles.summaryLabel}>Total Users</p>
              <p className={styles.summaryValue}>{summary.total.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {data.counts.length > 0 ? (
        <div className={styles.content}>
          <div className={styles.chartContainer}>
            <div className={styles.chart}>
              {data.counts.map((count, index) => {
                const maxCount = Math.max(...data.counts);
                const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                
                return (
                  <div key={index} className={styles.barColumn}>
                    <div className={styles.barValue}>{count}</div>
                    <div className={styles.barWrapper}>
                      <div 
                        className={styles.bar} 
                        style={{ height: `${height}%` }}
                        data-count={count}
                      />
                    </div>
                    <div className={styles.barLabel}>
                      {data.labels[index] || `Month ${index + 1}`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className={styles.insights}>
            <div className={styles.insightItem}>
              <span className={styles.insightIcon}>📅</span>
              <div>
                <p className={styles.insightLabel}>Monthly Average</p>
                <p className={styles.insightValue}>{summary.average}</p>
              </div>
            </div>
            
            <div className={styles.insightItem}>
              <span className={styles.insightIcon}>📊</span>
              <div>
                <p className={styles.insightLabel}>Latest Trend</p>
                <p className={`${styles.insightValue} ${summary.trend >= 0 ? styles.trendUp : styles.trendDown}`}>
                  {summary.trend >= 0 ? '+' : ''}{summary.trend}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>📭</span>
          <p>No user data available</p>
        </div>
      )}
    </div>
  );
};

export default StatCardOne;