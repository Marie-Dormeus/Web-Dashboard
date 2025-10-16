// LeftSection.jsx (updated)
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faEnvelope, 
  faLock, 
  faEye, 
  faEyeSlash, 
  faUserShield,
  faMugHot,
  faChevronRight,
  faCircleCheck,
  faSpinner
} from '@fortawesome/free-solid-svg-icons';
import styles from '@/css/homepage/LeftSection.module.css';
import { useAuth } from '@/context/AuthContext';

import ErrorToast from './Error';
import SuccessToast from './Success';

const LeftSection = () => {
  const { signIn } = useAuth();
  const router = useRouter();

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState(null); // { message }
  const [success, setSuccess] = useState(null); // { message, role }

  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      // cleanup timers on unmount
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const doRedirectByRole = (role) => {
    switch (role) {
      case 'SUPERADMIN':
        router.push('/superadmin/dashboard/');
        break;
      case 'ASSISTANT':
        router.push('/assistant/dashboard/');
        break;
      case 'CUSTOMER_CARE':
        router.push('/customercare/dashboard/');
        break;
      case 'IT_SUPPORT':
        router.push('/support/dashboard/');
        break;
      case 'MARKETING':
        router.push('/marketing/dashboard/');
        break;
      default:
        router.push('/');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const result = await signIn(formData);

      // show success toast and wait 3 seconds before redirecting
      const role = result.role;
      setIsLoading(false);
      setSuccess({ message: 'Signed in successfully', role });

      // when toast finishes (3s in component) we also perform redirect.
      // Keep a backup redirect in 3.3s in case toast timing differs.
      redirectTimerRef.current = setTimeout(() => {
        doRedirectByRole(role);
      }, 3300);

    } catch (err) {
      setIsLoading(false);
      const message = err?.message || 'Sign in failed';
      setError({ message });
    }
  };

  return (
    <div className={styles.leftSection}>
      <div className={styles.content}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.brand}>
            <div className={styles.logo}>
              <FontAwesomeIcon icon={faMugHot} className={styles.logoIcon} />
            </div>
            <div className={styles.brandText}>
              <h1 className={styles.brandName}>Fynder</h1>
              <p className={styles.brandTagline}>Administrator side</p>
            </div>
          </div>
        </div>

        {/* Welcome Section */}
        <div className={styles.welcome}>
          <h2 className={styles.welcomeTitle}>
            Welcome Back
            <span className={styles.welcomeEmoji}> ☕</span>
          </h2>
          <p className={styles.welcomeSubtitle}>
            Sign in to your workspace and continue your journey
          </p>
        </div>

        {/* Form */}
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.inputGroup}>
            <div className={styles.inputContainer}>
              <FontAwesomeIcon icon={faEnvelope} className={styles.inputIcon} />
              <input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                className={styles.input}
                required
                disabled={isLoading}
              />
              <div className={styles.inputFocusLine}></div>
            </div>
          </div>

          <div className={styles.inputGroup}>
            <div className={styles.inputContainer}>
              <FontAwesomeIcon icon={faLock} className={styles.inputIcon} />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                className={styles.input}
                required
                disabled={isLoading}
              />
              <div className={styles.inputFocusLine}></div>
              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
              >
                <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
              </button>
            </div>
          </div>

          <div className={styles.formOptions}>
            <label className={styles.checkboxContainer}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className={styles.checkbox}
                disabled={isLoading}
              />
              <span className={styles.checkboxCustom}>
                <FontAwesomeIcon icon={faCircleCheck} className={styles.checkIcon} />
              </span>
              <span className={styles.checkboxLabel}>Remember this device</span>
            </label>
            <a href="#" className={styles.forgotLink}>
              Forgot password?
            </a>
          </div>

          <button 
            type="submit" 
            className={`${styles.submitButton} ${isLoading ? styles.loading : ''}`}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <FontAwesomeIcon icon={faSpinner} className={`${styles.buttonIcon} ${styles.spinner}`} />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Continue to Dashboard</span>
                <FontAwesomeIcon icon={faChevronRight} className={styles.buttonIcon} />
              </>
            )}
          </button>
        </form>

        {/* Security Footer */}
        <div className={styles.securityFooter}>
          <FontAwesomeIcon icon={faUserShield} className={styles.securityIcon} />
          <span>Your data is protected with enterprise-grade security</span>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <ErrorToast
          message={error.message}
          onClose={() => setError(null)}
          duration={5000}
        />
      )}

      {success && (
        <SuccessToast
          message={success.message}
          duration={3000}
          onClose={() => {
            // clear success and redirect by role
            setSuccess(null);
            if (redirectTimerRef.current) {
              clearTimeout(redirectTimerRef.current);
              redirectTimerRef.current = null;
            }
            doRedirectByRole(success.role);
          }}
        />
      )}
    </div>
  );
};

export default LeftSection;
