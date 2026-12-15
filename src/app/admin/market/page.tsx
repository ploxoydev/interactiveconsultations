import { requireAdmin } from '@/lib/auth';
import platformConfig from '@/../config/platform.json';
import { MarketManager } from './market-manager';

export default async function MarketPage() {
  await requireAdmin();

  const allSymbols = Object.values(platformConfig.tracked_symbols).flat();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Рыночные котировки и метрики</h1>
        <p className="text-sm text-slate-400 mt-1">
          Мониторинг цен акций, ETF и мультипликаторов в реальном времени
        </p>
      </div>

      <MarketManager initialSymbols={allSymbols} />
    </div>
  );
}
