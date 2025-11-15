// app/superadmin/dashboard/page.js
import React from 'react';

import ClientOnly from '@/context/ClientOnly';
import AuthGate from '@/context/AuthGate';
import Location from '@/components/dashboard/superadmin/Layout/Location/Location';

export default function NightpassPage() {
  return (
    <ClientOnly>
      {/* AuthGate will verify the token / refresh if needed. */}
      <AuthGate>
          <Location />        
      </AuthGate>
    </ClientOnly>
  );
}
