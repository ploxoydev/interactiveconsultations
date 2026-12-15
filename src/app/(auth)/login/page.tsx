'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { createBrowserClient } from '@/lib/db/supabase-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Step = 'email' | 'otp';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createBrowserClient();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    setLoading(false);
    if (err) {
      setError(err.message === 'User not found'
        ? 'Этот email не зарегистрирован. Обратитесь к консультанту.'
        : `Ошибка: ${err.message}`);
      return;
    }
    setStep('otp');
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!otp || otp.length !== 6) return;
    setLoading(true);
    setError('');
    const { error: err } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: 'email',
    });
    setLoading(false);
    if (err) {
      setError('Неверный или истёкший код. Попробуйте снова.');
      return;
    }
    router.push('/app');
  }

  return (
    <div className="relative w-full max-w-md">
      {/* Animated gradient background blob */}
      <div
        className="absolute inset-0 -z-10 blur-3xl opacity-30 rounded-full"
        style={{
          background: 'radial-gradient(ellipse at 50% 50%, #059669 0%, #0d9488 40%, transparent 70%)',
          animation: 'pulse 8s ease-in-out infinite',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl p-8 shadow-2xl"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="text-4xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400"
          >
            АЛЬФА
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="mt-2 text-sm text-slate-400 tracking-wide"
          >
            Инвестиционный навигатор
          </motion.p>
        </div>

        {/* Form */}
        <AnimatePresence mode="wait">
          {step === 'email' ? (
            <motion.form
              key="email-form"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
              onSubmit={handleSendCode}
              className="space-y-4"
            >
              <div>
                <p className="text-sm text-slate-400 mb-4">
                  Введите email, который указал ваш консультант. Мы отправим код для входа.
                </p>
                <Input
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  placeholder="your@email.com"
                  autoComplete="email"
                  required
                  error={error}
                />
              </div>
              <Button type="submit" className="w-full" loading={loading} disabled={!email}>
                Получить код
              </Button>
            </motion.form>
          ) : (
            <motion.form
              key="otp-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              onSubmit={handleVerify}
              className="space-y-4"
            >
              <div>
                <p className="text-sm text-slate-400 mb-1">
                  Код отправлен на
                </p>
                <p className="text-sm font-medium text-emerald-400 mb-4">{email}</p>
                <Input
                  label="Код подтверждения"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); setError(''); }}
                  placeholder="123456"
                  autoComplete="one-time-code"
                  required
                  error={error}
                  className="font-mono text-center text-xl tracking-[0.5em]"
                />
              </div>
              <Button type="submit" className="w-full" loading={loading} disabled={otp.length !== 6}>
                Войти
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full text-slate-400 text-sm"
                onClick={() => { setStep('email'); setOtp(''); setError(''); }}
              >
                ← Изменить email
              </Button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Footer disclaimer */}
        <p className="mt-8 text-center text-[11px] text-slate-600 leading-relaxed">
          Образовательный материал. Не является индивидуальной инвестиционной или налоговой рекомендацией.
        </p>
      </motion.div>
    </div>
  );
}
