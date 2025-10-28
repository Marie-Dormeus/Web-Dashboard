// app/superadmin/dashboard/page.jsx
import React from 'react';
import ClientOnly from '@/context/ClientOnly';
import AuthGate from '@/context/AuthGate';
import RoleGate from '@/context/RoleGate'; 
import WalletAffiliate from '@/components/dashboard/superadmin/Layout/WalletAffiliate';

export default function DashboardPage() {
  return (
    <ClientOnly>
      <div style={{ backgroundColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', minHeight: '100vh' }}>
        {/* AuthGate will verify the token / refresh if needed. */}
        <AuthGate>
          <RoleGate allowedRoles={['SUPERADMIN']}>
            <WalletAffiliate />
          </RoleGate>
        </AuthGate>
      </div>
    </ClientOnly>
  );
}
