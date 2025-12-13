// app/superadmin/dashboard/page.js
import React from 'react';

import ClientOnly from '@/context/ClientOnly';
import AuthGate from '@/context/AuthGate';
import SeriousBadge from '@/components/dashboard/assistant/Layout/SeriousBadge';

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
