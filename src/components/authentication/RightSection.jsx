import React from 'react';
import Image from 'next/image';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faChartLine, 
  faUsers, 
  faRocket, 
  faCoffee,
  faLightbulb,
  faAward,
  faCheckCircle
} from '@fortawesome/free-solid-svg-icons';
import styles from '@/css/homepage/RightSection.module.css';

const RightSection = () => {
  return (
    <div className={styles.rightSection}>
      <div className={styles.backgroundPattern}></div>
      
      <div className={styles.content}>
        {/* Main Image */}
        <div className={styles.imageContainer}>
          <div className={styles.imageWrapper}>
            <Image
              src="/cx.png"
              alt="Productivity Dashboard"
              width={50}
              height={50}
              className={styles.mainImage}
              priority
            />
            <div className={styles.imageOverlay}></div>
          </div>
        </div>

        {/* Content */}
        <div className={styles.textContent}>
          <div className={styles.featureBadge}>
            <FontAwesomeIcon icon={faAward} className={styles.badgeIcon} />
            Over 10,000+ users
          </div>

          <h2 className={styles.heroTitle}>
            Dating Made
            <span className={styles.accentText}> Easier</span>
          </h2>

          <p className={styles.heroDescription}>
                Where people discover meaningful connections, real conversations, and authentic matches: all in one place with Fyndr.
           </p>

          {/* Stats */}
          <div className={styles.stats}>
            <div className={styles.stat}>
              <FontAwesomeIcon icon={faCheckCircle} className={styles.statIcon} />
              <div className={styles.statContent}>
                <div className={styles.statNumber}>98%</div>
                <div className={styles.statLabel}>Satisfaction</div>
              </div>
            </div>
            <div className={styles.stat}>
              <FontAwesomeIcon icon={faRocket} className={styles.statIcon} />
              <div className={styles.statContent}>
                <div className={styles.statNumber}>3x</div>
                <div className={styles.statLabel}>Faster</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RightSection;