// StatCardTwo.js
"use client";
import React, { useEffect, useState, useMemo } from "react";
import styles from "./StatCardTwo.module.css";
import { useAuth } from "@/context/AuthContext";

const StatCardTwo = () => {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [data, setData] = useState({ labels: [], averages: [], totals: [] });
  const [filteredData, setFilteredData] = useState({ labels: [], averages: [], totals: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState("3months");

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
        const response = await fetchWithAuth(`${apiBase}/api/reports/spend-per-person`);
        
        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }
        
        const json = await response.json();
        if (mounted) {
          const fullData = {
            labels: json.labels || [],
            averages: json.averages || [],
            totals: json.totals || []
          };
          setData(fullData);
          applyTimeRange(fullData, "3months");
        }
      } catch (err) {
        console.error("Spend data error:", err);
        if (mounted) {
          setError(err.message || "Failed to load spending data");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => { mounted = false; };
  }, [refreshAccessToken, fetchWithAuth]);

  const applyTimeRange = (data, range) => {
    if (!data.labels.length) return;
    
    let sliceCount;
    const totalItems = data.labels.length;
    
    switch(range) {
      case "3months":
        sliceCount = Math.min(3, totalItems);
        break;
      case "6months":
        sliceCount = Math.min(6, totalItems);
        break;
      case "12months":
        sliceCount = Math.min(12, totalItems);
        break;
      case "yearly":
        // Group by year if we have multi-year data
        if (totalItems > 12) {
          const yearlyData = groupYearly(data);
          setFilteredData(yearlyData);
          return;
        }
        sliceCount = Math.min(12, totalItems);
        break;
      default:
        sliceCount = totalItems;
    }
    
    const filtered = {
      labels: data.labels.slice(-sliceCount),
      averages: data.averages.slice(-sliceCount),
      totals: data.totals.slice(-sliceCount)
    };
    
    setFilteredData(filtered);
  };

  const groupYearly = (data) => {
    // Simple implementation - in production you'd parse dates
    const yearlyMap = new Map();
    
    data.labels.forEach((label, index) => {
      // Extract year from label (assuming format like "Jan 2023")
      const year = label.split(' ').pop() || "Unknown";
      const avg = data.averages[index] || 0;
      const total = data.totals[index] || 0;
      
      if (!yearlyMap.has(year)) {
        yearlyMap.set(year, { totalAvg: 0, totalSum: 0, count: 0 });
      }
      
      const yearData = yearlyMap.get(year);
      yearData.totalAvg += avg;
      yearData.totalSum += total;
      yearData.count += 1;
    });
    
    const labels = Array.from(yearlyMap.keys());
    const averages = Array.from(yearlyMap.values()).map(v => v.totalAvg / v.count);
    const totals = Array.from(yearlyMap.values()).map(v => v.totalSum);
    
    return { labels, averages, totals };
  };

  useEffect(() => {
    if (data.labels.length > 0) {
      applyTimeRange(data, timeRange);
    }
  }, [timeRange, data]);

  const handleTimeRangeChange = (range) => {
    setTimeRange(range);
  };

  const stats = useMemo(() => {
    if (!filteredData.averages.length) {
      return { current: 0, peak: 0, totalSpend: 0 };
    }
    
    const current = filteredData.averages[filteredData.averages.length - 1] || 0;
    const peak = Math.max(...filteredData.averages);
    const totalSpend = filteredData.totals.reduce((sum, total) => sum + total, 0);
    
    return { current, peak, totalSpend };
  }, [filteredData]);

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>Avg Spend / Person</h3>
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
          <h3 className={styles.title}>Avg Spend / Person</h3>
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
          <span className={styles.titleIcon}>💰</span>
          <div>
            <h3 className={styles.title}>Average Spend per Person</h3>
            <p className={styles.subtitle}>Completed transactions only</p>
          </div>
        </div>
        
        <div className={styles.controls}>
          <div className={styles.timeRangeSelector}>
            <span className={styles.selectorIcon}>📅</span>
            <select 
              value={timeRange}
              onChange={(e) => handleTimeRangeChange(e.target.value)}
              className={styles.select}
            >
              <option value="3months">Last 3 Months</option>
              <option value="6months">Last 6 Months</option>
              <option value="12months">Last 12 Months</option>
              <option value="yearly">Yearly View</option>
              <option value="all">All Time</option>
            </select>
          </div>
        </div>
      </div>

      <div className={styles.statsOverview}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>💵</div>
          <div>
            <p className={styles.statLabel}>Current Average</p>
            <p className={styles.statValue}>
              Ksh {stats.current.toLocaleString('en-KE', { 
                minimumFractionDigits: 2,
                maximumFractionDigits: 2 
              })}
            </p>
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📈</div>
          <div>
            <p className={styles.statLabel}>Peak Average</p>
            <p className={styles.statValue}>
              Ksh {stats.peak.toLocaleString('en-KE', { 
                minimumFractionDigits: 2,
                maximumFractionDigits: 2 
              })}
            </p>
          </div>
        </div>
      </div>

      {filteredData.averages.length > 0 ? (
        <div className={styles.content}>
          <div className={styles.progressGrid}>
            {filteredData.labels.map((label, index) => {
              const avg = filteredData.averages[index] || 0;
              const total = filteredData.totals[index] || 0;
              const percentage = stats.peak > 0 ? (avg / stats.peak) * 100 : 0;
              
              // Calculate trend
              const prevAvg = index > 0 ? filteredData.averages[index - 1] : avg;
              const trend = avg - prevAvg;
              const trendPercent = prevAvg > 0 ? ((trend / prevAvg) * 100) : 0;
              
              return (
                <div key={index} className={styles.progressItem}>
                  <div className={styles.progressHeader}>
                    <div className={styles.progressLabel}>
                      <span className={styles.labelIcon}>📅</span>
                      <span>{label}</span>
                    </div>
                    <div className={styles.progressStats}>
                      <span className={styles.avgValue}>
                        Ksh {avg.toLocaleString('en-KE', { 
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2 
                        })}
                      </span>
                      {index > 0 && (
                        <span className={`${styles.trend} ${trend >= 0 ? styles.trendUp : styles.trendDown}`}>
                          {trend >= 0 ? '↗' : '↘'} {Math.abs(trendPercent).toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className={styles.progressBar}>
                    <div 
                      className={styles.progressFill} 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  
                  <div className={styles.progressFooter}>
                    <span className={styles.totalLabel}>Total Period Spend:</span>
                    <span className={styles.totalValue}>
                      Ksh {total.toLocaleString('en-KE', { 
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2 
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className={styles.summary}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryIcon}>💎</span>
              <div>
                <p className={styles.summaryLabel}>Total Displayed Spend</p>
                <p className={styles.summaryValue}>
                  Ksh {stats.totalSpend.toLocaleString('en-KE', { 
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2 
                  })}
                </p>
              </div>
            </div>
            
            <div className={styles.summaryCard}>
              <span className={styles.summaryIcon}>📊</span>
              <div>
                <p className={styles.summaryLabel}>Periods Displayed</p>
                <p className={styles.summaryValue}>{filteredData.labels.length}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>📭</span>
          <p>No spending data available</p>
        </div>
      )}
    </div>
  );
};

export default StatCardTwo;