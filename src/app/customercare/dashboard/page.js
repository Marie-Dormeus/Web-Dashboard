// app/customercare/dashboard/page.jsx
import React from 'react';
import ClientOnly from '@/context/ClientOnly';
import AuthGate from '@/context/AuthGate';
import RoleGate from '@/context/RoleGate'; 
import Holder from '@/components/dashboard/superadmin/Layout/Holder';

export default function DashboardPage() {
  return (
    <ClientOnly>
      {/* AuthGate will verify the token / refresh if needed. */}
      <AuthGate>
        {/* Optional: require SUPERADMIN role only */}
        <RoleGate allowedRoles={['CUSTOMER_CARE']}>
          <Holder />
        </RoleGate>
      </AuthGate>
    </ClientOnly>
  );
}
