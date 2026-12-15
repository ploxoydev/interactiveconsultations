'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, X, Save } from 'lucide-react';
import { createBrowserClient } from '@/lib/db/supabase-client';

interface NotesPanelProps {
  moduleId: string;
}

export function NotesPanel({ moduleId }: NotesPanelProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(true);
  const supabase = createBrowserClient();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load notes on mount
  useEffect(() => {
    // Skip Supabase calls in dev mock mode
    if (process.env.NEXT_PUBLIC_DEV_MOCK_AUTH === 'true') return;
    supabase
      .from('notes')
      .select('text')
      .eq('module_id', moduleId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.text) setText(data.text);
      });
  }, [moduleId, supabase]);

  function handleChange(val: string) {
    setText(val);
    setSaved(false);
    clearTimeout(debounceRef.current ?? undefined);
    debounceRef.current = setTimeout(async () => {
      // Skip Supabase in dev mock mode — just mark as saved
      if (process.env.NEXT_PUBLIC_DEV_MOCK_AUTH === 'true') {
        setSaved(true);
        return;
      }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from('notes').upsert(
        { user_id: user.id, module_id: moduleId, text: val },
        { onConflict: 'user_id,module_id' }
      );
      setSaved(true);
    }, 1000);
  }

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full bg-slate-800 border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition-all shadow-lg"
        title="Заметки"
      >
        <BookOpen className="h-4 w-4 text-emerald-400" />
        <span className="hidden sm:inline">Заметки</span>
      </button>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/40"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-sm bg-slate-900 border-l border-slate-800 flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-sm font-semibold text-slate-100">Мои заметки</h2>
                </div>
                <div className="flex items-center gap-2">
                  {!saved && (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Save className="h-3 w-3" /> Сохраняется...
                    </span>
                  )}
                  {saved && text && (
                    <span className="text-[10px] text-emerald-500">Сохранено</span>
                  )}
                  <button
                    onClick={() => setOpen(false)}
                    className="text-slate-500 hover:text-slate-200 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <textarea
                value={text}
                onChange={(e) => handleChange(e.target.value)}
                placeholder="Пишите здесь свои заметки, вопросы и инсайты по модулю..."
                className="flex-1 resize-none bg-transparent p-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none leading-relaxed"
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
