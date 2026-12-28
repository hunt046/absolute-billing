import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import BillingApp from '@/components/BillingApp';
import { SaasLandingPage } from '@/components/features/SaasLandingPage';
import { AUTH_COOKIE, verifyToken } from '@/lib/auth-edge';

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }) {
  const token = cookies().get(AUTH_COOKIE)?.value;
  const session = await verifyToken(token);

  if (session?.sub) {
    if (session.isSuperAdmin && searchParams?.view !== 'gym') {
      redirect('/superadmin');
    }
    return <BillingApp />;
  }

  return <SaasLandingPage />;
}
