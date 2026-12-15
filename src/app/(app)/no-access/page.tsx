import Link from 'next/link';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NoAccessPage() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="text-center space-y-6 max-w-sm">
        <div className="mx-auto w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center">
          <Lock className="h-8 w-8 text-slate-400" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-slate-100">Доступ не открыт</h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Эта тема станет доступна после подтверждения оплаты. Обратитесь к вашему консультанту.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/app">← В личный кабинет</Link>
        </Button>
      </div>
    </div>
  );
}
