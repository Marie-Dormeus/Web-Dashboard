// app/superadmin/dashboard/page.jsx
import React from 'react';
import ClientOnly from '@/context/ClientOnly';
import AuthGate from '@/context/AuthGate';
import Users from '@/components/dashboard/superadmin/Layout/Search';

export default function DashboardPage() {
  return (
    <ClientOnly>
      {/* AuthGate will verify the token / refresh if needed. */}
      <AuthGate>
          <Users />
      </AuthGate>
    </ClientOnly>
  );
}
