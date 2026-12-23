import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { RealPortfolioTracker } from '@/components/portfolio/real-portfolio-tracker';

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ clientId?: string }>;
}

export default async function AdminPortfolioPage({ searchParams }: Props) {
  await requireAdmin();
  const { clientId } = await searchParams;

  return (
    <div className="space-y-6">
      <Link
        href={clientId ? `/admin/clients/${clientId}` : '/admin/clients'}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {clientId ? 'Назад к карточке клиента' : 'Все клиенты'}
      </Link>
      <div>
        <h1 className="text-2xl font-bold text-slate-100">
          {clientId ? 'Портфель клиента (режим просмотра)' : 'Портфель'}
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Актуальные позиции, дневной и общий P&amp;L, сравнение с SPY и концентрация по секторам.
        </p>
      </div>
      <RealPortfolioTracker clientId={clientId} readOnly={Boolean(clientId)} />
    </div>
  );
}
