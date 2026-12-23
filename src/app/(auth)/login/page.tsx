'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { createBrowserClient } from '@/lib/db/supabase-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type AuthTab = 'login' | 'register';
type LoginMethod = 'password' | 'otp-email' | 'otp-code';

function getSafeRedirectTarget(): string {
  if (typeof window === 'undefined') return '/app';
  const target = new URLSearchParams(window.location.search).get('redirectTo');
  if (target && target.startsWith('/') && !target.startsWith('//')) {
    return target;
  }
  return '/app';
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createBrowserClient();

  const [tab, setTab] = useState<AuthTab>('login');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('password');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t === 'register') setTab('register');
  }, []);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setError('');

    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    setLoading(false);
    if (err) {
      setError('Неверный email или пароль. Если вы ещё не регистрировались, откройте вкладку «Регистрация».');
      return;
    }

    router.push(getSafeRedirectTarget());
    router.refresh();
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Заполните имя, email и пароль (от 6 символов).');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Не удалось завершить регистрацию.');
        setLoading(false);
        return;
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      setLoading(false);
      if (signInErr) {
        setTab('login');
        setLoginMethod('password');
        setError('Аккаунт создан! Войдите с указанными email и паролем.');
        return;
      }

      router.push(getSafeRedirectTarget());
      router.refresh();
    } catch {
      setLoading(false);
      setError('Ошибка сети при регистрации. Попробуйте снова.');
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: false },
    });
    setLoading(false);
    if (err) {
      setError(
        err.message === 'User not found'
          ? 'Этот email не зарегистрирован. Перейдите во вкладку «Регистрация».'
          : `Ошибка: ${err.message}`
      );
      return;
    }
    setLoginMethod('otp-code');
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!otp || otp.length !== 6) return;
    setLoading(true);
    setError('');
    const { error: err } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: otp,
      type: 'email',
    });
    setLoading(false);
    if (err) {
      setError('Неверный или истёкший код. Попробуйте снова.');
      return;
    }
    router.push(getSafeRedirectTarget());
    router.refresh();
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
        <div className="text-center mb-6">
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

        {/* Auth tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950/80 border border-slate-800 mb-6">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(''); }}
            className={`py-2 text-sm font-medium rounded-lg transition-colors ${
              tab === 'login'
                ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(''); }}
            className={`py-2 text-sm font-medium rounded-lg transition-colors ${
              tab === 'register'
                ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Регистрация
          </button>
        </div>

        <AnimatePresence mode="wait">
          {tab === 'register' ? (
            <motion.form
              key="register-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleRegister}
              className="space-y-4"
            >
              <p className="text-xs text-slate-400">
                Создайте личный кабинет. После регистрации консультант откроет доступ к выбранным программам.
              </p>
              <Input
                label="Имя и фамилия"
                type="text"
                value={fullName}
                onChange={(e) => { setFullName(e.target.value); setError(''); }}
                placeholder="Иван Петров"
                autoComplete="name"
                required
              />
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                placeholder="your@email.com"
                autoComplete="email"
                required
              />
              <Input
                label="Пароль"
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                placeholder="Минимум 6 символов"
                autoComplete="new-password"
                required
                error={error}
              />
              <Button
                type="submit"
                className="w-full"
                loading={loading}
                disabled={!fullName.trim() || !email.trim() || password.length < 6}
              >
                Создать аккаунт
              </Button>
            </motion.form>
          ) : loginMethod === 'password' ? (
            <motion.form
              key="password-form"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              onSubmit={handlePasswordLogin}
              className="space-y-4"
            >
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                placeholder="your@email.com"
                autoComplete="email"
                required
              />
              <Input
                label="Пароль"
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                error={error}
              />
              <Button type="submit" className="w-full" loading={loading} disabled={!email || !password}>
                Войти
              </Button>
              <button
                type="button"
                onClick={() => { setLoginMethod('otp-email'); setError(''); }}
                className="w-full text-center text-xs text-slate-400 hover:text-emerald-400 transition-colors pt-1"
              >
                Войти по одноразовому коду (OTP) на email
              </button>
            </motion.form>
          ) : loginMethod === 'otp-email' ? (
            <motion.form
              key="otp-email-form"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleSendOtp}
              className="space-y-4"
            >
              <p className="text-xs text-slate-400">
                Введите ваш email — мы отправим 6-значный одноразовый код для входа.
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
              <Button type="submit" className="w-full" loading={loading} disabled={!email}>
                Получить код
              </Button>
              <button
                type="button"
                onClick={() => { setLoginMethod('password'); setError(''); }}
                className="w-full text-center text-xs text-slate-400 hover:text-emerald-400 transition-colors pt-1"
              >
                ← Вернуться ко входу по паролю
              </button>
            </motion.form>
          ) : (
            <motion.form
              key="otp-code-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleVerifyOtp}
              className="space-y-4"
            >
              <div>
                <p className="text-sm text-slate-400 mb-1">Код отправлен на</p>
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
                onClick={() => { setLoginMethod('otp-email'); setOtp(''); setError(''); }}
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
