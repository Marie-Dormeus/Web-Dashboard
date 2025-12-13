// StatCardFour.js
"use client";
import React, { useEffect, useState, useMemo } from "react";
import styles from "./StatCardFour.module.css";
import { useAuth } from "@/context/AuthContext";

const StatCardFour = () => {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [data, setData] = useState({ brackets: [], totals: [], counts: [] });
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
        const response = await fetchWithAuth(`${apiBase}/api/reports/age-bracket-spend`);
        
        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }
        
        const json = await response.json();
        if (mounted) {
          setData({
            brackets: json.brackets || [],
            totals: json.totalSpend || [],
            counts: json.usersCount || []
          });
        }
      } catch (err) {
        console.error("Age bracket data error:", err);
        if (mounted) {
          setError(err.message || "Failed to load age data");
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
      return { totalUsers: 0, totalSpend: 0, maxSpend: 0 };
    }
    
    const totalUsers = data.counts.reduce((sum, count) => sum + count, 0);
    const totalSpend = data.totals.reduce((sum, amount) => sum + amount, 0);
    const maxSpend = Math.max(...data.totals);
    
    return { totalUsers, totalSpend, maxSpend };
  }, [data]);

  const getBracketIcon = (bracket) => {
    if (bracket.includes('18') || bracket.includes('Under')) return '🧑‍🎓';
    if (bracket.includes('25') || bracket.includes('20')) return '🧑‍💼';
    if (bracket.includes('35') || bracket.includes('30')) return '👨‍💼';
    if (bracket.includes('45') || bracket.includes('40')) return '👨‍🔬';
    if (bracket.includes('55') || bracket.includes('50')) return '👨‍🏫';
    if (bracket.includes('65') || bracket.includes('60+') || bracket.includes('Above')) return '🧓';
    return '👤';
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h3 className={styles.title}>Age Insights</h3>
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
          <h3 className={styles.title}>Age Insights</h3>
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
          <span className={styles.titleIcon}>🎂</span>
          <div>
            <h3 className={styles.title}>Age Bracket Analysis</h3>
            <p className={styles.subtitle}>Spending patterns by age group</p>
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

      {data.brackets.length > 0 ? (
        <div className={styles.content}>
          <div className={styles.ageGroups}>
            <div className={styles.tableHeader}>
              <div className={styles.headerCell}>Age Group</div>
              <div className={styles.headerCell}>Users</div>
              <div className={styles.headerCell}>Total Spend</div>
              <div className={styles.headerCell}>Avg per User</div>
            </div>
            
            <div className={styles.tableBody}>
              {data.brackets.map((bracket, index) => {
                const total = data.totals[index] || 0;
                const count = data.counts[index] || 0;
                const avg = count > 0 ? total / count : 0;
                const userPercentage = summary.totalUsers > 0 
                  ? (count / summary.totalUsers) * 100 
                  : 0;
                const spendPercentage = summary.maxSpend > 0 
                  ? (total / summary.maxSpend) * 100 
                  : 0;
                
                return (
                  <div key={index} className={styles.tableRow}>
                    <div className={styles.ageCell}>
                      <div className={styles.ageInfo}>
                        <span className={styles.ageIcon}>
                          {getBracketIcon(bracket)}
                        </span>
                        <span className={styles.ageBracket}>{bracket}</span>
                      </div>
                      <div className={styles.ageProgress}>
                        <div 
                          className={styles.ageProgressBar} 
                          style={{ width: `${userPercentage}%` }}
                        />
                      </div>
                    </div>
                    
                    <div className={styles.userCell}>
                      <div className={styles.userCount}>{count}</div>
                      <div className={styles.userPercentage}>
                        {userPercentage.toFixed(1)}%
                      </div>
                    </div>
                    
                    <div className={styles.spendCell}>
                      <div className={styles.spendAmount}>
                        Ksh {total.toLocaleString('en-KE', { 
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2 
                        })}
                      </div>
                      <div className={styles.spendProgress}>
                        <div 
                          className={styles.spendProgressBar} 
                          style={{ width: `${spendPercentage}%` }}
                        />
                      </div>
                    </div>
                    
                    <div className={styles.avgCell}>
                      <div className={styles.avgAmount}>
                        Ksh {avg.toLocaleString('en-KE', { 
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2 
                        })}
                      </div>
                      <div className={styles.avgIndicator}>
                        {avg > (summary.totalSpend / summary.totalUsers) ? '↑' : '↓'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className={styles.insights}>
            <div className={styles.insightCard}>
              <div className={styles.insightHeader}>
                <span className={styles.insightIcon}>📈</span>
                <h5 className={styles.insightTitle}>Highest Spending Group</h5>
              </div>
              {data.brackets.length > 0 && (
                <>
                  <p className={styles.insightValue}>
                    {data.brackets[data.totals.indexOf(summary.maxSpend)]}
                  </p>
                  <p className={styles.insightDescription}>
                    Contributes {(summary.maxSpend / summary.totalSpend * 100).toFixed(1)}% of total
                  </p>
                </>
              )}
            </div>
            
            <div className={styles.insightCard}>
              <div className={styles.insightHeader}>
                <span className={styles.insightIcon}>🎯</span>
                <h5 className={styles.insightTitle}>Segments</h5>
              </div>
              <p className={styles.insightValue}>
                {data.brackets.length} age groups
              </p>
              <p className={styles.insightDescription}>
                Active demographic segments
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>📭</span>
          <p>No age bracket data available</p>
        </div>
      )}
    </div>
  );
};

export default StatCardFour;