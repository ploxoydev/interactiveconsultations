'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CheckItem {
  id: string;
  category: string;
  question: string;
  tip: string;
  critical: boolean;
}

const CHECKLIST: CheckItem[] = [
  { id: '1', category: 'Лицензия', question: 'Брокер имеет лицензию SEC / FINRA (для US) или местного регулятора?', tip: 'Проверьте на brokercheck.finra.org или сайте регулятора.', critical: true },
  { id: '2', category: 'Лицензия', question: 'Есть страхование вкладов (SIPC для US)?', tip: 'SIPC покрывает до $500,000 при банкротстве брокера.', critical: true },
  { id: '3', category: 'Комиссии', question: 'Комиссии за сделки прозрачны и разумны?', tip: 'Норма для крупных US-брокеров: $0 за акции/ETF. Скрытые спреды — тревожный знак.', critical: false },
  { id: '4', category: 'Комиссии', question: 'Нет скрытых комиссий за неактивность, вывод средств?', tip: 'Проверьте fee schedule. Хорошие брокеры не берут за неактивность.', critical: false },
  { id: '5', category: 'Безопасность', question: 'Есть двухфакторная аутентификация (2FA)?', tip: 'Обязательно включите 2FA. SMS < Authenticator app < Аппаратный ключ.', critical: true },
  { id: '6', category: 'Безопасность', question: 'Средства клиентов сегрегированы от средств брокера?', tip: 'По закону брокер обязан держать ваши деньги отдельно.', critical: true },
  { id: '7', category: 'Доступ', question: 'Поддерживает W-8BEN для нерезидентов США?', tip: 'Без W-8BEN с дивидендов удержат 30% вместо 15%.', critical: false },
  { id: '8', category: 'Доступ', question: 'Вывод средств занимает разумное время (1-5 дней)?', tip: 'Если вывод занимает недели — серьёзный красный флаг.', critical: true },
  { id: '9', category: 'Репутация', question: 'Брокер работает более 5 лет?', tip: 'Молодые компании несут повышенный риск. Fidelity, Schwab, Interactive Brokers — десятилетия.', critical: false },
  { id: '10', category: 'Репутация', question: 'Нет массовых жалоб на невозможность вывода?', tip: 'Проверьте отзывы на Trustpilot, Reddit, форумах.', critical: true },
];

export default function BrokerChecklistWidget() {
  const [checked, setChecked] = useState<Record<string, boolean | null>>({});

  const toggle = (id: string) => {
    setChecked(prev => ({
      ...prev,
      [id]: prev[id] === true ? false : prev[id] === false ? null : true,
    }));
  };

  const answered = Object.values(checked).filter(v => v !== null && v !== undefined).length;
  const passed = Object.values(checked).filter(v => v === true).length;
  const failed = Object.values(checked).filter(v => v === false).length;
  const criticalFailed = CHECKLIST.filter(c => c.critical && checked[c.id] === false).length;

  const score = answered > 0 ? Math.round((passed / answered) * 100) : 0;
  const categories = [...new Set(CHECKLIST.map(c => c.category))];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-emerald-400" />
        <h3 className="text-lg font-bold text-slate-100">Проверь брокера</h3>
      </div>

      <p className="text-sm text-slate-400">
        Пройдите чек-лист перед открытием счёта. Нажимайте: ✅ = да, ❌ = нет.
      </p>

      {/* Progress */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(answered / CHECKLIST.length) * 100}%` }} />
        </div>
        <span className="text-xs text-slate-400 font-mono tabular-nums">{answered}/{CHECKLIST.length}</span>
      </div>

      {/* Checklist */}
      <div className="space-y-4">
        {categories.map(cat => (
          <div key={cat}>
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{cat}</h4>
            <div className="space-y-1.5">
              {CHECKLIST.filter(c => c.category === cat).map(item => (
                <button key={item.id} onClick={() => toggle(item.id)}
                  className={cn(
                    'w-full text-left rounded-lg border p-3 transition-all flex items-start gap-3',
                    checked[item.id] === true ? 'border-emerald-500/30 bg-emerald-500/5' :
                    checked[item.id] === false ? 'border-rose-500/30 bg-rose-500/5' :
                    'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                  )}>
                  <div className={cn(
                    'mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0',
                    checked[item.id] === true ? 'border-emerald-500 bg-emerald-500' :
                    checked[item.id] === false ? 'border-rose-500 bg-rose-500' :
                    'border-slate-600'
                  )}>
                    {checked[item.id] === true && <Check className="h-3 w-3 text-white" />}
                    {checked[item.id] === false && <X className="h-3 w-3 text-white" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-200">
                      {item.question}
                      {item.critical && <span className="text-rose-400 ml-1">*</span>}
                    </p>
                    {checked[item.id] !== null && checked[item.id] !== undefined && (
                      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="text-[10px] text-slate-500 mt-1">{item.tip}</motion.p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Score */}
      {answered >= 5 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className={cn('rounded-xl border p-4 text-center',
            criticalFailed > 0 ? 'border-rose-500/30 bg-rose-500/5' :
            score >= 80 ? 'border-emerald-500/30 bg-emerald-500/5' :
            'border-amber-500/30 bg-amber-500/5'
          )}>
          <p className={cn('text-lg font-bold',
            criticalFailed > 0 ? 'text-rose-400' : score >= 80 ? 'text-emerald-400' : 'text-amber-400'
          )}>
            {criticalFailed > 0 ? `🚨 ${criticalFailed} критических провалов` :
             score >= 80 ? '✅ Брокер прошёл проверку' : '⚠️ Есть вопросы'}
          </p>
          <p className="text-xs text-slate-400 mt-1">{passed} ✅ / {failed} ❌ из {answered} проверенных</p>
        </motion.div>
      )}

      <p className="text-xs text-slate-600"><span className="text-rose-400">*</span> — критически важные пункты. Провал = не открывайте счёт.</p>
    </div>
  );
}
