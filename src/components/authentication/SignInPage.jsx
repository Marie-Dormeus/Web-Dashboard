import React from 'react';
import LeftSection from './LeftSection';
import RightSection from './RightSection';
import styles from '@/css/homepage/SignInPage.module.css';

const SignInPage = () => {
  return (
    <div className={styles.container}>
      <div className={styles.layout}>
        <LeftSection />
        <RightSection />
      </div>
    </div>
  );
};

export default SignInPage;