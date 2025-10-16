import React from 'react';
import styles from '@/css/dashboard/superadmin/View.module.css';

export default function View({ isSidebarCollapsed }) {
  const usersData = [
    {
      id: 1,
      user: { name: 'John Doe' },
      email: 'john.doe@example.com',
      status: 'Active',
      joined: 'Jan 15, 2023',
      matches: 12
    },
    {
      id: 2,
      user: { name: 'Jane Smith' },
      email: 'jane.smith@example.com',
      status: 'Inactive',
      joined: 'Feb 20, 2023',
      matches: 8
    },
    {
      id: 3,
      user: { name: 'Mike Johnson' },
      email: 'mike.johnson@example.com',
      status: 'Active',
      joined: 'Mar 10, 2023',
      matches: 15
    },
    {
      id: 4,
      user: { name: 'Sarah Wilson' },
      email: 'sarah.wilson@example.com',
      status: 'Pending',
      joined: 'Apr 5, 2023',
      matches: 5
    },
    {
      id: 5,
      user: { name: 'Alex Chen' },
      email: 'alex.chen@example.com',
      status: 'Active',
      joined: 'May 18, 2023',
      matches: 20
    }
  ];

  const getStatusClass = (status) => {
    switch (status.toLowerCase()) {
      case 'active':
        return styles.statusActive;
      case 'inactive':
        return styles.statusInactive;
      case 'pending':
        return styles.statusPending;
      default:
        return styles.statusDefault;
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getRandomColor = (name) => {
    const colors = [
      '#6A0DAD', '#8B4513', '#A0522D', '#CD853F', '#D2691E',
      '#8B7355', '#A52A2A', '#DAA520', '#B8860B', '#BC8F8F'
    ];
    const index = name.length % colors.length;
    return colors[index];
  };

  return (
    <div className={`${styles.viewContainer} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>Recent Users</h2>
          <div className={styles.headerStats}>
            <div className={styles.statItem}>
              <span className={styles.statNumber}>{usersData.length}</span>
              <span className={styles.statLabel}>Total Users</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statNumber}>
                {usersData.filter(u => u.status === 'Active').length}
              </span>
              <span className={styles.statLabel}>Active</span>
            </div>
          </div>
        </div>
        <div className={styles.headerActions}>
          <button className={styles.filterBtn}>
            <span>Filter</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z"/>
            </svg>
          </button>
          <button className={styles.exportBtn}>
            Export CSV
          </button>
        </div>
      </div>
      
      <div className={styles.tableWrapper}>
        <table className={styles.usersTable}>
          <thead>
            <tr>
              <th className={styles.userColumn}>
                <div className={styles.columnHeader}>
                  User
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7 10l5 5 5-5z"/>
                  </svg>
                </div>
              </th>
              <th className={styles.emailColumn}>
                <div className={styles.columnHeader}>
                  Email
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7 10l5 5 5-5z"/>
                  </svg>
                </div>
              </th>
              <th className={styles.statusColumn}>
                <div className={styles.columnHeader}>
                  Status
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7 10l5 5 5-5z"/>
                  </svg>
                </div>
              </th>
              <th className={styles.joinedColumn}>
                <div className={styles.columnHeader}>
                  Joined
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7 10l5 5 5-5z"/>
                  </svg>
                </div>
              </th>
              <th className={styles.matchesColumn}>
                <div className={styles.columnHeader}>
                  Matches
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7 10l5 5 5-5z"/>
                  </svg>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {usersData.map((user, index) => (
              <tr key={user.id} className={styles.tableRow}>
                <td className={styles.userCell}>
                  <div className={styles.userInfo}>
                    <div 
                      className={styles.avatar}
                      style={{ backgroundColor: getRandomColor(user.user.name) }}
                    >
                      <span className={styles.avatarInitials}>
                        {getInitials(user.user.name)}
                      </span>
                    </div>
                    <div className={styles.userDetails}>
                      <span className={styles.userName}>{user.user.name}</span>
                      <span className={styles.userId}>ID: {user.id.toString().padStart(3, '0')}</span>
                    </div>
                  </div>
                </td>
                <td className={styles.emailCell}>
                  <div className={styles.emailWrapper}>
                    <span className={styles.emailText}>{user.email}</span>
                  </div>
                </td>
                <td className={styles.statusCell}>
                  <span className={`${styles.statusBadge} ${getStatusClass(user.status)}`}>
                    <span className={styles.statusDot}></span>
                    {user.status}
                  </span>
                </td>
                <td className={styles.joinedCell}>
                  <div className={styles.joinedWrapper}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className={styles.calendarIcon}>
                      <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19a2 2 0 002 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/>
                    </svg>
                    {user.joined}
                  </div>
                </td>
                <td className={styles.matchesCell}>
                  <div className={styles.matchesWrapper}>
                    <div className={styles.matchesVisual}>
                      <div 
                        className={styles.matchesBar}
                        style={{ width: `${(user.matches / 20) * 100}%` }}
                      ></div>
                    </div>
                    <span className={styles.matchesCount}>{user.matches}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.tableFooter}>
        <div className={styles.footerInfo}>
          Showing {usersData.length} of {usersData.length} users
        </div>
        <div className={styles.pagination}>
          <button className={styles.paginationBtn}>Previous</button>
          <button className={`${styles.paginationBtn} ${styles.active}`}>1</button>
          <button className={styles.paginationBtn}>2</button>
          <button className={styles.paginationBtn}>3</button>
          <button className={styles.paginationBtn}>Next</button>
        </div>
      </div>
    </div>
  );
}