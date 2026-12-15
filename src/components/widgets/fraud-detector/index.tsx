'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, MessageCircle, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const RED_FLAGS = [
  { keyword: 'гарантированн', flag: '🚩 Гарантированная доходность', explanation: 'Инвестиции НЕ бывают гарантированными. Если обещают «100% безрисково» — это мошенничество.' },
  { keyword: 'без риск', flag: '🚩 Без риска', explanation: 'Любая инвестиция несёт риск. «Безрисково» = красный флаг.' },
  { keyword: '% в день', flag: '🚩 Процент в день', explanation: 'Доходность 1% в день = 3,678% годовых. Это невозможно легально.' },
  { keyword: '% в месяц', flag: '🚩 Высокий процент в месяц', explanation: '10% в месяц = 214% годовых. Даже лучшие хедж-фонды делают 20-30% в год.' },
  { keyword: 'пирамид', flag: '🚩 Признаки пирамиды', explanation: 'Если доход зависит от привлечения новых участников — это финансовая пирамида.' },
  { keyword: 'реферал', flag: '🚩 Реферальная система', explanation: 'Бонусы за привлечение — классический признак сетевого маркетинга или пирамиды.' },
  { keyword: 'секретн', flag: '🚩 Секретная стратегия', explanation: '«Секретный алгоритм» = невозможно проверить. Легитимные фонды раскрывают стратегию.' },
  { keyword: 'только сегодня', flag: '🚩 Давление по времени', explanation: 'Срочность и давление — манипуляция. Хорошая инвестиция не убежит за день.' },
  { keyword: 'все зарабатыва', flag: '🚩 «Все зарабатывают»', explanation: 'Социальное давление. Проверяйте факты, а не чужие скриншоты прибыли.' },
  { keyword: 'вывод', flag: '⚠️ Проблемы с выводом', explanation: 'Если платформа задерживает вывод средств — это серьёзный тревожный сигнал.' },
  { keyword: 'крипто.*фонд', flag: '🚩 Нерегулируемый крипто-фонд', explanation: 'Крипто-фонды без лицензии регулятора — зона повышенного риска.' },
  { keyword: 'binomo|olymp|iq option', flag: '🚩 Бинарные опционы', explanation: 'Бинарные опционы запрещены в ЕС. Статистически 80%+ трейдеров теряют деньги.' },
];

const SAMPLE_TEXTS = [
  'Уникальная возможность! Гарантированная доходность 15% в месяц без риска. Только сегодня — вход от $500. Приглашайте друзей и получайте реферальные бонусы!',
  'Инвестиционный фонд XYZ, зарегистрирован SEC, лицензия #12345. Среднегодовая доходность 12% за последние 5 лет. Прошлые результаты не гарантируют будущих.',
  'Секретная стратегия нашего алгоритма приносит 2% в день! Все зарабатывают! Пополните счёт сейчас — акция заканчивается через 2 часа.',
];

export default function FraudDetectorWidget() {
  const [text, setText] = useState('');
  const [analyzed, setAnalyzed] = useState(false);

  const flags = text.length > 0 ? RED_FLAGS.filter(rf => {
    const regex = new RegExp(rf.keyword, 'i');
    return regex.test(text);
  }) : [];

  const riskLevel = flags.length === 0 ? 'low' : flags.length <= 2 ? 'medium' : 'high';

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-5 w-5 text-rose-400" />
        <h3 className="text-lg font-bold text-slate-100">Детектор красных флагов</h3>
      </div>

      <p className="text-sm text-slate-400">
        Вставьте текст «инвестиционного предложения» — мы проверим его на типичные признаки мошенничества.
      </p>

      {/* Sample texts */}
      <div className="space-y-1">
        <p className="text-xs text-slate-500">Примеры для проверки:</p>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_TEXTS.map((t, i) => (
            <button key={i} onClick={() => { setText(t); setAnalyzed(false); }}
              className="rounded-md border border-slate-700 bg-slate-800/50 px-2 py-1 text-xs text-slate-400 hover:border-slate-600 transition-all">
              Пример {i + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="space-y-2">
        <textarea value={text} onChange={e => { setText(e.target.value); setAnalyzed(false); }}
          placeholder="Вставьте текст предложения..."
          rows={4}
          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-rose-500/50 resize-none" />
        <Button onClick={() => setAnalyzed(true)} disabled={text.length < 10} className="w-full gap-1.5">
          <Send className="h-3.5 w-3.5" /> Проверить
        </Button>
      </div>

      {/* Results */}
      {analyzed && text.length >= 10 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          {/* Risk level */}
          <div className={cn('rounded-xl border p-4 text-center',
            riskLevel === 'high' ? 'border-rose-500/40 bg-rose-500/10' :
            riskLevel === 'medium' ? 'border-amber-500/40 bg-amber-500/10' :
            'border-emerald-500/40 bg-emerald-500/10'
          )}>
            <p className={cn('text-lg font-bold',
              riskLevel === 'high' ? 'text-rose-400' : riskLevel === 'medium' ? 'text-amber-400' : 'text-emerald-400'
            )}>
              {riskLevel === 'high' ? '🚨 Высокий риск мошенничества' :
               riskLevel === 'medium' ? '⚠️ Есть подозрительные признаки' :
               '✅ Явных красных флагов не найдено'}
            </p>
            <p className="text-xs text-slate-400 mt-1">Найдено флагов: {flags.length}</p>
          </div>

          {/* Flags list */}
          {flags.length > 0 && (
            <div className="space-y-2">
              {flags.map((f, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                  className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
                  <p className="text-sm font-medium text-rose-300">{f.flag}</p>
                  <p className="text-xs text-slate-400 mt-1">{f.explanation}</p>
                </motion.div>
              ))}
            </div>
          )}

          {flags.length === 0 && (
            <p className="text-xs text-slate-400">
              Автоматический анализ не заменяет здравый смысл. Всегда проверяйте лицензию компании в реестре регулятора.
            </p>
          )}
        </motion.div>
      )}

      <p className="text-xs text-slate-600 italic">Образовательный инструмент. Не является юридической консультацией.</p>
    </div>
  );
}
