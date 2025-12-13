// app/customercare/dashboard/page.jsx
import React from 'react';
import ClientOnly from '@/context/ClientOnly';
import AuthGate from '@/context/AuthGate';
import Stats from '@/components/dashboard/superadmin/Layout/Reports/Stats';

export default function DashboardPage() {
  return (
    <ClientOnly>
      {/* AuthGate will verify the token / refresh if needed. */}
      <AuthGate>
          <Stats />
      </AuthGate>
    </ClientOnly>
  );
}
