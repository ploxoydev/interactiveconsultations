import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getUser } from '@/lib/auth';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { LiveSessionBanner } from '@/components/session/live-session-banner';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/login');

  return (
    <div className="min-h-screen bg-[#0b0f14] flex flex-col">
      <Header user={user} />
      <Suspense fallback={null}>
        <LiveSessionBanner userRole={user.role} />
      </Suspense>
      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}
