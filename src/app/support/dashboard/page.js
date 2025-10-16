import RoleAuthGate from '@/sessions/RoleAuthGate';

export default function ITSupportDashboardPage() {
  return (
    <RoleAuthGate requiredRole="IT_SUPPORT">

    </RoleAuthGate>
  );
}
