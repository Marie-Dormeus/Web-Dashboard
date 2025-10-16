import React from 'react';
import Growth from './Growth';
import Recent from './Recent';
import styles from '@/css/dashboard/superadmin/Detail.module.css';

const Detail = ({ isSidebarCollapsed }) => {
  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.growthContainer}>
        <Growth isSidebarCollapsed={isSidebarCollapsed} />
      </div>
      <div className={styles.recentContainer}>
        <Recent isSidebarCollapsed={isSidebarCollapsed} />
      </div>
    </div>
  );
};

export default Detail;