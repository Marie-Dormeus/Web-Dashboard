"use client";
import React from 'react';
import Revenue from './Revenue';
import C2B from './C2B';
import styles from '@/css/dashboard/superadmin/shell.module.css';

export default function Shell() {
  return (
    <div className={styles.shell}>
      <div className={styles.backgroundDesign}>
        <div className={styles.geometricShape1}></div>
        <div className={styles.geometricShape2}></div>
        <div className={styles.geometricShape3}></div>
      </div>
      <div className={styles.headerSection}>
        <Revenue />
      </div>
      <div className={styles.contentSection}>
        <C2B />
      </div>
    </div>
  );
}