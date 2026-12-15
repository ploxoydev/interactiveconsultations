import { redirect } from 'next/navigation';
import { IS_DEV_MOCK } from '@/lib/dev-mock';

export default async function RootPage() {
  if (IS_DEV_MOCK) {
    redirect('/app');
  }

  // In production, middleware handles the redirect
  // If we reach here, middleware already checked auth
  redirect('/app');
}
