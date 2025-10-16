'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faChartLine, 
  faChartBar, 
  faUsers, 
  faUserCircle,
  faHeart,
  faComments,
  faHandshake,
  faMoneyBillWave,
  faClipboardList,
  faShieldAlt,
  faCog,
  faBars,
  faChevronLeft
} from '@fortawesome/free-solid-svg-icons';
import styles from '@/css/dashboard/superadmin/Sidebar.module.css';

const Sidebar = ({ onToggle, isCollapsed }) => {
  const [isMobile, setIsMobile] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  const menuGroups = [
    {
      name: 'Main',
      items: [
        { name: 'Dashboard', icon: faChartLine, path: '/superadmin/dashboard' },
        { name: 'Analytics', icon: faChartBar, path: '/superadmin/analytics' }
      ]
    },
    {
      name: 'Management',
      items: [
        { name: 'Users', icon: faUsers, path: '/superadmin/users' },
        { name: 'Roles & Permissions', icon: faUserCircle, path: '/superadmin/profile' },
        { name: 'Matches', icon: faHeart, path: '/superadmin/matches' },
        { name: 'Conversation', icon: faComments, path: '/superadmin/conversation' }
      ]
    },
    {
      name: 'Business',
      items: [
        { name: 'Affiliates', icon: faHandshake, path: '/superadmin/affiliates' },
        { name: 'Revenue', icon: faMoneyBillWave, path: '/superadmin/revenue' }
      ]
    },
    {
      name: 'Systems',
      items: [
        { name: 'Reports', icon: faClipboardList, path: '/superadmin/reports' },
        { name: 'Moderation', icon: faShieldAlt, path: '/superadmin/moderation' },
        { name: 'Settings', icon: faCog, path: '/superadmin/settings' }
      ]
    }
  ];

  if (isMobile) {
    return null;
  }

  const isActive = (path) => {
    if (!pathname) return false;
    // exact match or startsWith for nested routes
    return pathname === path || pathname.startsWith(path + '/') || pathname.startsWith(path);
  };

  return (
    <div className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ''}`}>
      {/* Logo Section */}
      <div className={styles.logoSection}>
        <div className={styles.logoContainer}>
          <img 
            src="/s.png" 
            alt="Fynder Logo" 
            className={styles.logo}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
          <div className={styles.logoPlaceholder}>
            <span className={styles.logoText}>F</span>
          </div>
          {!isCollapsed && <h1 className={styles.appName}>Fynder</h1>}
        </div>
        <button 
          className={styles.toggleButton}
          onClick={onToggle}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <FontAwesomeIcon icon={isCollapsed ? faBars : faChevronLeft} />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className={styles.navigation}>
        {menuGroups.map((group, index) => (
          <div key={group.name} className={styles.menuGroup}>
            {!isCollapsed && (
              <h3 className={styles.groupTitle}>{group.name}</h3>
            )}
            <ul className={styles.menuList}>
              {group.items.map((item) => {
                const activeClass = isActive(item.path) ? styles.active : '';

                return (
                  <li key={item.name} className={`${styles.menuItem} ${activeClass}`}>
                    <Link 
                      href={item.path}
                      className={styles.menuLink}
                      title={isCollapsed ? item.name : ''}
                    >
                      <FontAwesomeIcon 
                        icon={item.icon} 
                        className={styles.menuIcon}
                      />
                      {!isCollapsed && (
                        <span className={styles.menuText}>{item.name}</span>
                      )}
                      <span className={styles.hoverEffect}></span>
                      {isCollapsed && (
                        <div className={styles.tooltip}>
                          {item.name}
                        </div>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {!isCollapsed && index < menuGroups.length - 1 && (
              <div className={styles.groupDivider}></div>
            )}
          </div>
        ))}
      </nav>
    </div>
  );
};

export default Sidebar;
