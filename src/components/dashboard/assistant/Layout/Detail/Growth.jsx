import React from 'react';
import styles from '@/css/dashboard/superadmin/Growth.module.css';

const Growth = ({ isSidebarCollapsed }) => {
  // Enhanced sample data for last 7 days
  const growthData = [
    { day: 'Mon', value: 65, trend: 'up' },
    { day: 'Tue', value: 85, trend: 'up' },
    { day: 'Wed', value: 75, trend: 'down' },
    { day: 'Thu', value: 90, trend: 'up' },
    { day: 'Fri', value: 95, trend: 'up' },
    { day: 'Sat', value: 80, trend: 'down' },
    { day: 'Sun', value: 70, trend: 'down' }
  ];

  const maxValue = Math.max(...growthData.map(item => item.value));

  const getBarColor = (value, trend) => {
    if (value >= 90) return 'linear-gradient(to top, #6A0DAD, #9C8FFF)';
    if (value >= 75) return 'linear-gradient(to top, #6A0DAD, #9C8FFF)';
    return 'linear-gradient(to top, #6A0DAD, #9C8FFF)';
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.header}>
        <h2 className={styles.title}>App Growth Analytics</h2>
        <div className={styles.timeFilter}>
          <select className={styles.select}>
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
            <option>Last 90 Days</option>
          </select>
        </div>
      </div>
      
      <div className={styles.chartContainer}>
        <div className={styles.yAxis}>
          <span>100%</span>
          <span>75%</span>
          <span>50%</span>
          <span>25%</span>
          <span>0%</span>
        </div>
        <div className={styles.chart}>
          {growthData.map((item, index) => (
            <div key={index} className={styles.barContainer}>
              <div
                className={`${styles.bar} ${styles[item.trend]}`}
                style={{ 
                  height: `${(item.value / maxValue) * 100}%`,
                  background: getBarColor(item.value, item.trend)
                }}
              >
                <span className={styles.barValue}>{item.value}%</span>
                <div className={styles.trendIndicator}>
                  {item.trend === 'up' ? '↗' : '↘'}
                </div>
              </div>
              <span className={styles.barLabel}>{item.day}</span>
            </div>
          ))}
        </div>
      </div>
      
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📈</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>+24%</div>
            <div className={styles.statLabel}>Total Growth</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🏆</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>95%</div>
            <div className={styles.statLabel}>Peak Performance</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📅</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>Friday</div>
            <div className={styles.statLabel}>Best Day</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Growth;