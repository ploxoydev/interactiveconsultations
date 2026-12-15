/**
 * Admin: Session Management
 * List active/ended sessions, create new session
 */
import { requireAdmin } from '@/lib/auth';
import { SessionManager } from './session-manager';

export default async function SessionsPage() {
  await requireAdmin();

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Управление сессиями</h1>
        <p className="text-slate-400 mt-1">
          Создайте живую сессию с клиентом для интерактивной консультации
        </p>
      </div>
      <SessionManager />
    </div>
  );
}
