// RoleGate.jsx
'use client';

import React, { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

/**
 * allowedRoles: array of role strings, e.g. ['SUPERADMIN'], or ['ASSISTANT','MARKETING']
 */
export default function RoleGate({ allowedRoles = [], children }) {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // if user is null we let AuthGate handle auth (or you could show a loader)
    if (!user) return;
    // If user exists but role not allowed, redirect away
    if (!allowedRoles.includes(user.role)) {
      router.push('/'); // or a "not authorized" page
    }
  }, [user, allowedRoles, router]);

  // Only render children when user exists AND role allowed
  if (!user) return null;
  if (!allowedRoles.includes(user.role)) return null;

  return <>{children}</>;
}
