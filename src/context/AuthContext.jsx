"use client";
// inside AuthProvider
import React, { createContext, useState, useContext, useCallback, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080';
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const router = useRouter();
  const [accessToken, setAccessTokenState] = useState(null);
  const accessTokenRef = useRef(null); // always holds latest token
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  // single-flight refresh promise
  const refreshPromiseRef = useRef(null);

  // keep state + ref in sync
  const setAccessToken = (token) => {
    accessTokenRef.current = token;
    setAccessTokenState(token);
  };

  const signIn = async ({ email, password }) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      setAccessToken(data.accessToken);
      setUser({ email: data.email, role: data.role });
      setLoading(false);
      return { role: data.role, email: data.email };
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const signOut = async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (e) { /* ignore */ }
    setAccessToken(null);
    setUser(null);
    router.push('/');
    // Optionally broadcast logout to other tabs (not shown here)
  };

  // refreshAccessToken with single-flight
  const refreshAccessToken = useCallback(async () => {
    // if a refresh is already in progress, return the same promise
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    // create a fresh promise and store it
    refreshPromiseRef.current = (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/refresh`, {
          method: 'GET',
          credentials: 'include'
        });
        const data = await res.json();
        if (!res.ok) {
          // clear token and user if refresh fails
          setAccessToken(null);
          setUser(null);
          refreshPromiseRef.current = null;
          return false;
        }
        setAccessToken(data.accessToken);
        setUser({ email: data.email, role: data.role });
        refreshPromiseRef.current = null;
        return true;
      } catch (e) {
        setAccessToken(null);
        setUser(null);
        refreshPromiseRef.current = null;
        return false;
      }
    })();

    return refreshPromiseRef.current;
  }, []);

  // verifyAccessToken can remain, but you don't want it to trigger redirect before refresh attempt
  const verifyAccessToken = useCallback(async (token) => {
    if (!token) return false;
    try {
      const res = await fetch(`${API_BASE}/api/auth/verify`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return false;
      const data = await res.json();
      setUser({ email: data.email, role: data.role });
      return true;
    } catch (e) {
      return false;
    }
  }, []);

  // fetch helper that attaches token and retries once after refresh
  const fetchWithAuth = useCallback(async (input, init = {}) => {
    // prepare headers
    const headers = new Headers(init.headers || {});
    const token = accessTokenRef.current;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (!headers.get('Content-Type')) headers.set('Content-Type', 'application/json');

    let res = await fetch(input, { ...init, headers, credentials: 'include' });

    // if 401, try refreshing once, then retry
    if (res.status === 401) {
      const refreshed = await refreshAccessToken();
      if (refreshed && accessTokenRef.current) {
        const retryHeaders = new Headers(init.headers || {});
        retryHeaders.set('Authorization', `Bearer ${accessTokenRef.current}`);
        if (!retryHeaders.get('Content-Type')) retryHeaders.set('Content-Type', 'application/json');
        res = await fetch(input, { ...init, headers: retryHeaders, credentials: 'include' });
      }
    }

    return res;
  }, [refreshAccessToken]);

  // On mount, attempt to bootstrap auth state (do not redirect here; let consumer decide)
  useEffect(() => {
    (async () => {
      // optionally attempt to refresh on provider mount
      await refreshAccessToken();
    })();
  }, [refreshAccessToken]);

  return (
    <AuthContext.Provider value={{
      accessToken: accessTokenRef.current,
      setAccessToken,
      user,
      loading,
      signIn,
      signOut,
      refreshAccessToken,
      verifyAccessToken,
      fetchWithAuth
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
