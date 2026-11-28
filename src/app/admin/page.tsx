import AdminDashboard from '@/components/AdminDashboard';
import { getAdminSession } from '@/lib/auth';
import { siteConfig } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getAdminSession();
  return (
    <AdminDashboard
      initialUser={session}
      siteName={siteConfig.name}
      siteColor={siteConfig.color}
    />
  );
}
