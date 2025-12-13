// Stats.jsx
import React from 'react';
import styles from './Stats.module.css';
import StatCardOne from './StatCardOne';
import StatCardTwo from './StatCardTwo';
import StatCardThree from './StatCardThree';
import StatCardFour from './StatCardFour';


const Stats = () => {
  return (
    <div className={styles.statsContainer}>
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>Analytics Dashboard</h1>
        <p className={styles.pageSubtitle}>Key performance indicators and insights</p>
      </div>
      
      <div className={styles.statsColumn}>
        <div className={styles.gridSection}>
          <h2 className={styles.sectionTitle}>📈 Growth Metrics</h2>
          <div className={styles.gridRow}>
            <StatCardOne />
          </div>
        </div>
        
        <div className={styles.gridSection}>
          <h2 className={styles.sectionTitle}>💰 Spending Analytics</h2>
          <div className={styles.gridRow}>
            <StatCardTwo />
            <StatCardFour />
          </div>
        </div>
        
        <div className={styles.gridSection}>
          <h2 className={styles.sectionTitle}>👥 Demographic Insights</h2>
          <div className={styles.gridRow}>
            <StatCardThree />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Stats;