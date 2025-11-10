// app/superadmin/dashboard/page.jsx
import React from 'react';

import ClientOnly from '@/context/ClientOnly';
import AuthGate from '@/context/AuthGate';
import SeriousBadge from '@/components/dashboard/superadmin/Layout/SeriousBadge';

export default function NightpassPage() {
  return (
    <ClientOnly>
      {/* AuthGate will verify the token / refresh if needed. */}
      <AuthGate>
          <SeriousBadge />        
      </AuthGate>
    </ClientOnly>
  );
}
