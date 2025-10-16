"use client";
import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

const AuthGate = ({ children }) => {
  const { accessToken, verifyAccessToken, refreshAccessToken } = useAuth();
  const [isAuth, setIsAuth] = useState(null); // null = loading, true/false = done
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    (async () => {
      // 1) try verify if token available
      if (accessToken) {
        const ok = await verifyAccessToken(accessToken);
        if (ok) {
          if (mounted) setIsAuth(true);
          return;
        }
      }

      // 2) token missing or verify failed -> attempt refresh
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        if (mounted) setIsAuth(true);
        return;
      }

      // 3) refresh failed -> not authenticated
      if (mounted) {
        setIsAuth(false);
        router.push('/'); // or /login
      }
    })();

    return () => { mounted = false; };
  }, [accessToken, verifyAccessToken, refreshAccessToken, router]);

  if (isAuth === null) {
    // still verifying / refreshing: show spinner or null
    return null; // or spinner
  }

  if (!isAuth) return null;

  return <>{children}</>;
};

export default AuthGate;
