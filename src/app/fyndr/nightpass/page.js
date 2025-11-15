// app/superadmin/dashboard/page.js
import React from 'react';
import ClientOnly from '@/context/ClientOnly';
import AuthGate from '@/context/AuthGate';
import NightPass from '@/components/dashboard/superadmin/Layout/NightPass';

export default function NightpassPage() {
  return (
    <ClientOnly>
      {/* AuthGate will verify the token / refresh if needed. */}
      <AuthGate>
          <NightPass />
      </AuthGate>
    </ClientOnly>
  );
}
