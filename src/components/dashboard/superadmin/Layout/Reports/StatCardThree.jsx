// StatCardThree.js
"use client";
import React, { useEffect, useState, useMemo } from "react";
import styles from "./StatCardThree.module.css";
import { useAuth } from "@/context/AuthContext";

const StatCardThree = () => {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [data, setData] = useState({ genders: [], counts: [], spend: [] });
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
        const response = await fetchWithAuth(`${apiBase}/api/reports/gender-report`);
        
        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }
        
        const json = await response.json();
        if (mounted) {
          setData({
            genders: json.genders || [],
            counts: json.usersCount || [],
            spend: json.totalSpend || []
          });
        }
      } catch (err) {
        console.error("Gender data error:", err);
        if (mounted) {
          setError(err.message || "Failed to load gender data");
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
    if (!data.counts.length) {
      return { totalUsers: 0, totalSpend: 0, averageSpend: 0 };
    }
    
    const totalUsers = data.counts.reduce((sum, count) => sum + count, 0);
    const totalSpend = data.spend.reduce((sum, amount) => sum + amount, 0);
    const averageSpend = totalUsers > 0 ? totalSpend / totalUsers : 0;
    
    return { totalUsers, totalSpend, averageSpend };
  }, [data]);

  const getGenderIcon = (gender) => {
    const normalized = gender?.toLowerCase() || '';
    if (normalized.includes('male')) return '👨';
    if (normalized.includes('female')) return '👩';
    if (normalized.includes('other') || normalized.includes('prefer')) return '🧑';
    return '👤';
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>Gender Insights</h3>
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
          <h3 className={styles.title}>Gender Insights</h3>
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
          <span className={styles.titleIcon}>👥</span>
          <div>
            <h3 className={styles.title}>Demographic Insights</h3>
            <p className={styles.subtitle}>Gender distribution & spending patterns</p>
          </div>
        </div>
        
        <div className={styles.summarySection}>
          <div className={styles.summaryCard}>
            <span className={styles.summaryIcon}>👥</span>
            <div>
              <p className={styles.summaryLabel}>Total Users</p>
              <p className={styles.summaryValue}>{summary.totalUsers.toLocaleString()}</p>
            </div>
          </div>
          
          <div className={styles.summaryCard}>
            <span className={styles.summaryIcon}>💰</span>
            <div>
              <p className={styles.summaryLabel}>Total Spend</p>
              <p className={styles.summaryValue}>
                Ksh {summary.totalSpend.toLocaleString('en-KE', { 
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2 
                })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {data.genders.length > 0 ? (
        <div className={styles.content}>
          <div className={styles.distribution}>
            <div className={styles.distributionHeader}>
              <h4 className={styles.distributionTitle}>Gender Distribution</h4>
              <span className={styles.distributionSubtitle}>Users by gender</span>
            </div>
            
            <div className={styles.genderCards}>
              {data.genders.map((gender, index) => {
                const count = data.counts[index] || 0;
                const percentage = summary.totalUsers > 0 
                  ? (count / summary.totalUsers) * 100 
                  : 0;
                const spend = data.spend[index] || 0;
                const avgSpend = count > 0 ? spend / count : 0;
                
                return (
                  <div key={index} className={styles.genderCard}>
                    <div className={styles.genderHeader}>
                      <div className={styles.genderIconContainer}>
                        <span className={styles.genderIcon}>
                          {getGenderIcon(gender)}
                        </span>
                      </div>
                      <div className={styles.genderInfo}>
                        <h5 className={styles.genderName}>
                          {gender || 'Not Specified'}
                        </h5>
                        <div className={styles.genderStats}>
                          <span className={styles.genderCount}>{count} users</span>
                          <span className={styles.genderPercentage}>
                            ({percentage.toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className={styles.spendingInfo}>
                      <div className={styles.spendingItem}>
                        <span className={styles.spendingLabel}>Total Spend</span>
                        <span className={styles.spendingValue}>
                          Ksh {spend.toLocaleString('en-KE', { 
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2 
                          })}
                        </span>
                      </div>
                      
                      <div className={styles.spendingItem}>
                        <span className={styles.spendingLabel}>Avg per User</span>
                        <span className={styles.spendingValue}>
                          Ksh {avgSpend.toLocaleString('en-KE', { 
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2 
                          })}
                        </span>
                      </div>
                    </div>
                    
                    <div className={styles.progressBar}>
                      <div 
                        className={styles.progressFill} 
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className={styles.insights}>
            <div className={styles.insightCard}>
              <div className={styles.insightHeader}>
                <span className={styles.insightIcon}>📊</span>
                <h5 className={styles.insightTitle}>Average Spend</h5>
              </div>
              <p className={styles.insightValue}>
                Ksh {summary.averageSpend.toLocaleString('en-KE', { 
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2 
                })}
              </p>
              <p className={styles.insightDescription}>Per user across all genders</p>
            </div>
            
            <div className={styles.insightCard}>
              <div className={styles.insightHeader}>
                <span className={styles.insightIcon}>⚡</span>
                <h5 className={styles.insightTitle}>Performance</h5>
              </div>
              <p className={styles.insightValue}>
                {data.genders.length} segments
              </p>
              <p className={styles.insightDescription}>Active gender groups</p>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>📭</span>
          <p>No demographic data available</p>
        </div>
      )}
    </div>
  );
};

export default StatCardThree;