import React from 'react';
import styles from '@/css/dashboard/superadmin/Recent.module.css';

const Recent = ({ isSidebarCollapsed }) => {
  // Enhanced sample activities with status indicators
  const activities = [
    {
      id: 1,
      type: 'New user registered',
      user: 'John Doe',
      time: '2 mins ago',
      icon: '👤',
      status: 'success',
      priority: 'high'
    },
    {
      id: 2,
      type: 'New match created',
      users: ['Alice', 'Bob'],
      time: '15 mins ago',
      icon: '💞',
      status: 'success',
      priority: 'medium'
    },
    {
      id: 3,
      type: 'Conversation started',
      users: ['Mike', 'Sarah'],
      time: '1 hour ago',
      icon: '💬',
      status: 'info',
      priority: 'medium'
    },
    {
      id: 4,
      type: 'Payment received',
      amount: '$49.99',
      user: 'Emma Wilson',
      time: '2 hours ago',
      icon: '💰',
      status: 'success',
      priority: 'high'
    },
    {
      id: 5,
      type: 'New user registered',
      user: 'Alex Johnson',
      time: '3 hours ago',
      icon: '👤',
      status: 'success',
      priority: 'medium'
    },
    {
      id: 6,
      type: 'System alert',
      message: 'Server maintenance scheduled',
      time: '4 hours ago',
      icon: '⚠️',
      status: 'warning',
      priority: 'low'
    }
  ];

  const getActivityContent = (activity) => {
    switch (activity.type) {
      case 'New user registered':
        return `${activity.user} joined the app`;
      case 'New match created':
        return `${activity.users[0]} matched with ${activity.users[1]}`;
      case 'Conversation started':
        return `${activity.users[0]} started chatting with ${activity.users[1]}`;
      case 'Payment received':
        return `${activity.amount} from ${activity.user}`;
      case 'System alert':
        return activity.message;
      default:
        return activity.type;
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      success: '#27ae60',
      warning: '#b41854ff',
      info: '#3498db',
      error: '#700b39ff'
    };
    return colors[status] || '#95a5a6';
  };

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.header}>
        <h2 className={styles.title}>Recent Activity</h2>
        <div className={styles.activityCount}>
          <span className={styles.count}>{activities.length}</span>
          <span>Activities</span>
        </div>
      </div>
      
      <div className={styles.activities}>
        {activities.map((activity) => (
          <div 
            key={activity.id} 
            className={`${styles.activityItem} ${styles[activity.priority]}`}
            style={{ borderLeftColor: getStatusColor(activity.status) }}
          >
            <div className={styles.activityIcon} style={{ backgroundColor: `${getStatusColor(activity.status)}15` }}>
              {activity.icon}
            </div>
            <div className={styles.activityContent}>
              <div className={styles.activityHeader}>
                <span className={styles.activityType}>{activity.type}</span>
                <span 
                  className={styles.statusDot} 
                  style={{ backgroundColor: getStatusColor(activity.status) }}
                />
              </div>
              <div className={styles.activityDescription}>
                {getActivityContent(activity)}
              </div>
              <div className={styles.activityTime}>{activity.time}</div>
            </div>
          </div>
        ))}
      </div>
      
      <div className={styles.footer}>
        <button className={styles.viewAllButton}>
          <span>View All Activity</span>
          <span className={styles.buttonIcon}>→</span>
        </button>
      </div>
    </div>
  );
};

export default Recent;