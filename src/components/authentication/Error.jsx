// Error.jsx (improved)
'use client';

import React, { useEffect, useState } from 'react';
import styles from '@/css/homepage/Error.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTriangleExclamation, faTimes, faCircleXmark } from '@fortawesome/free-solid-svg-icons';

export default function ErrorToast({ message = 'Something went wrong', duration = 5000, onClose = () => {} }) {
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

    // Auto close
    const autoClose = setTimeout(() => handleClose(), duration);

    return () => {
      cancelAnimationFrame(inT);
      clearInterval(progressInterval);
      clearTimeout(autoClose);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => onClose(), 300);
  };

  return (
    <div className={`${styles.container} ${visible ? styles.show : ''}`} role="alert" aria-live="assertive">
      {/* Progress Bar */}
      <div className={styles.progressBar}>
        <div 
          className={styles.progressFill} 
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className={styles.iconContainer}>
        <FontAwesomeIcon icon={faCircleXmark} className={styles.icon} />
      </div>
      
      <div className={styles.content}>
        <div className={styles.title}>Authentication Error</div>
        <div className={styles.message}>{message}</div>
      </div>
      
      <button 
        className={styles.close} 
        onClick={handleClose} 
        aria-label="Dismiss error"
      >
        <FontAwesomeIcon icon={faTimes} />
      </button>
    </div>
  );
}