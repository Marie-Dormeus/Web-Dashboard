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
  faTimes
} from '@fortawesome/free-solid-svg-icons';
import styles from '@/css/dashboard/superadmin/Navbar.module.css';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();

  const menuGroups = [
    {
      name: 'Main',
      items: [
        { name: 'Dashboard', icon: faChartLine, path: '/superadmin/dashboard' },
        { name: 'Analytics', icon: faChartBar, path: '/fyndr/analytics' }
      ]
    },
    {
      name: 'Management',
      items: [
        { name: 'Users', icon: faUsers, path: '/superadmin/users' },
        { name: 'Roles & Permissions', icon: faUserCircle, path: '/superadmin/profile' },
        { name: 'Matches', icon: faHeart, path: '/fyndr/matches' },
        { name: 'Conversation', icon: faComments, path: '/fyndr/conversation' }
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
        { name: 'Reports', icon: faClipboardList, path: '/fyndr/reports' },
        { name: 'Moderation', icon: faShieldAlt, path: '/fyndr/moderation' },
        { name: 'Settings', icon: faCog, path: '/fyndr/settings' }
      ]
    }
  ];

  // Close menu when route changes
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMenuOpen]);

  const isActive = (path) => {
    if (!pathname) return false;
    return pathname === path || pathname.startsWith(path + '/') || pathname.startsWith(path);
  };

  return (
    <>
      {/* Mobile Navbar */}
      <nav className={styles.navbar}>
        <div className={styles.navbarContent}>
          {/* Logo */}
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
            <h1 className={styles.appName}>Fynder</h1>
          </div>

          {/* Hamburger Menu */}
          <button 
            className={styles.menuButton}
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu"
          >
            <FontAwesomeIcon icon={faBars} />
          </button>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div className={`${styles.menuOverlay} ${isMenuOpen ? styles.menuOpen : ''}`}>
        {/* Backdrop */}
        <div 
          className={styles.backdrop}
          onClick={() => setIsMenuOpen(false)}
        />
        
        {/* Menu Panel */}
        <div className={styles.menuPanel}>
          {/* Header with Close Button */}
          <div className={styles.menuHeader}>
            <div className={styles.menuLogo}>
              <div className={styles.logoPlaceholder}>
                <span className={styles.logoText}>F</span>
              </div>
              <h2 className={styles.menuAppName}>Fynder</h2>
            </div>
            <button 
              className={styles.closeButton}
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close menu"
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className={styles.mobileNavigation}>
            {menuGroups.map((group, index) => (
              <div key={group.name} className={styles.mobileMenuGroup}>
                <h3 className={styles.mobileGroupTitle}>{group.name}</h3>
                <ul className={styles.mobileMenuList}>
                  {group.items.map((item) => {
                    const activeClass = isActive(item.path) ? styles.mobileActive : '';

                    return (
                      <li key={item.name} className={`${styles.mobileMenuItem} ${activeClass}`}>
                        <Link 
                          href={item.path}
                          className={styles.mobileMenuLink}
                        >
                          <FontAwesomeIcon 
                            icon={item.icon} 
                            className={styles.mobileMenuIcon}
                          />
                          <span className={styles.mobileMenuText}>{item.name}</span>
                          <span className={styles.mobileHoverEffect}></span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {index < menuGroups.length - 1 && (
                  <div className={styles.mobileGroupDivider}></div>
                )}
              </div>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
};

export default Navbar;