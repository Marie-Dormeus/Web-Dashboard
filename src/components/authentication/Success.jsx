// Success.jsx (improved)
'use client';

import React, { useEffect, useState } from 'react';
import styles from '@/css/homepage/Success.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faCircleCheck, 
  faRocket, 
  faWandMagicSparkles  // 👈 use this instead of faSparkles
} from '@fortawesome/free-solid-svg-icons';

export default function SuccessToast({ message = 'Signed in successfully', duration = 3000, onClose = () => {} }) {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    // Animate in
    const inT = requestAnimationFrame(() => setVisible(true));

    // Progress bar animation
    const startTime = Date.now();
    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
    }, 50);

    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onClose(), 300);
    }, duration);

    return () => {
      cancelAnimationFrame(inT);
      clearInterval(progressInterval);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`${styles.container} ${visible ? styles.show : ''}`} role="status" aria-live="polite">
      {/* Progress Bar */}
      <div className={styles.progressBar}>
        <div 
          className={styles.progressFill} 
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Background Pattern */}
      <div className={styles.pattern}></div>
      
      <div className={styles.iconContainer}>
        <FontAwesomeIcon icon={faCircleCheck} className={styles.icon} />
        <div className={styles.sparkle}>
          <FontAwesomeIcon icon={faWandMagicSparkles} />
        </div>
      </div>
      
      <div className={styles.content}>
        <div className={styles.title}>Welcome Back!</div>
        <div className={styles.message}>{message}</div>
        <div className={styles.redirectText}>
          <FontAwesomeIcon icon={faRocket} className={styles.rocketIcon} />
          Redirecting to dashboard...
        </div>
      </div>
    </div>
  );
}