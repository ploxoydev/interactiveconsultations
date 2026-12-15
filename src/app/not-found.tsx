import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="text-center space-y-4">
        <p className="text-7xl font-bold text-slate-800">404</p>
        <h1 className="text-2xl font-semibold text-slate-200">Страница не найдена</h1>
        <p className="text-slate-400">Запрошенная страница не существует.</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 mt-4 text-emerald-400 hover:text-emerald-300 transition-colors text-sm"
        >
          ← На главную
        </Link>
      </div>
    </div>
  );
}
