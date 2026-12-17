'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ApiUnreachableError, hospitalApi } from '@/lib/api';
import { useServerStatus } from '@/lib/use-server-status';

// Use process.env.NEXT_PUBLIC_DEMO_MODE directly in expressions so Next.js/Webpack
// folds `"false" !== "false"` to `false` during AST parsing and eliminates all demo
// UI, strings, and dynamic chunks completely from production bundles.
const DemoLoginPresets =
  process.env.NEXT_PUBLIC_DEMO_MODE !== 'false'
    ? dynamic(() => import('@/components/auth/demo-login-presets').then((mod) => mod.DemoLoginPresets), {
        ssr: false,
      })
    : null;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [loginQueued, setLoginQueued] = useState(false);
  const server = useServerStatus();

  const doLogin = useCallback(
    async (targetEmail = email, targetPass = password) => {
      setError('');
      setIsLoading(true);
      try {
        const result = await hospitalApi.login(targetEmail, targetPass);
        if (typeof window !== 'undefined') {
          localStorage.setItem('userEmail', targetEmail);
          localStorage.setItem('userName', result.user.name);
          localStorage.setItem('userRole', result.user.role);
        }
        router.push('/');
      } catch (err) {
        if (err instanceof ApiUnreachableError) {
          setLoginQueued(true);
          server.recheck();
        } else {
          setError(err instanceof Error ? err.message : 'Login failed. Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [email, password, router, server.recheck]
  );

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || (process.env.NEXT_PUBLIC_DEMO_MODE === 'false' && !password)) {
      setError('Please enter email and password');
      return;
    }
    if (process.env.NEXT_PUBLIC_DEMO_MODE === 'false' && server.status !== 'ready') {
      setLoginQueued(true);
      if (server.status === 'offline') server.recheck();
      return;
    }
    void doLogin(email.trim(), password);
  };

  const handleSelectDemoPreset = (presetEmail: string) => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'false') {
      setEmail(presetEmail);
      setPassword('');
      void doLogin(presetEmail, '');
    }
  };

  useEffect(() => {
    if (loginQueued && server.status === 'ready') {
      setLoginQueued(false);
      void doLogin(email.trim(), password);
    }
    if (server.status === 'offline') setLoginQueued(false);
  }, [loginQueued, server.status, doLogin, email, password]);

  const waiting =
    process.env.NEXT_PUBLIC_DEMO_MODE === 'false' &&
    loginQueued &&
    server.status !== 'ready' &&
    server.status !== 'offline';

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2457A7] via-[#1E4A8E] to-[#16335F] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo/Header */}
        <div className="text-center mb-6">
          <div className="inline-flex h-16 w-16 items-center justify-center border-2 border-white bg-white text-lg font-bold text-[#2457A7] rounded-xl shadow-lg">
            ERP
          </div>
          <h1 className="text-3xl font-extrabold text-white mt-3">HOPE ERP</h1>
          <p className="text-white/80 text-sm mt-1">Medical Centre &amp; Management ERP — Karachi</p>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-xl shadow-2xl p-7 border border-[#E2E8F0]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-[#263548]">Sign in</h2>
            {process.env.NEXT_PUBLIC_DEMO_MODE !== 'false' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E6F5F3] text-[#2A9D8F] border border-[#2A9D8F]/30">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#2A9D8F]" /> Demo Mode
              </span>
            )}
          </div>

          {process.env.NEXT_PUBLIC_DEMO_MODE !== 'false' && (
            <div className="mb-5 p-3 rounded-lg bg-[#EAF2FB] border border-[#2457A7]/20 text-xs text-[#263548]">
              <div className="flex items-center gap-1.5 font-bold mb-1 text-[#2457A7]">
                <Sparkles className="h-3.5 w-3.5" /> Presentation Ready Demo
              </div>
              Runs fully in-browser with realistic Karachi hospital data. Changes are saved to localStorage.
            </div>
          )}

          {process.env.NEXT_PUBLIC_DEMO_MODE === 'false' && server.status === 'waking' && (
            <div role="status" aria-live="polite" className="mb-4 flex gap-3 p-3 bg-[#FEF7ED] border border-[#E5A84B]/30 rounded text-[#D99A32] text-sm">
              <Loader2 className="h-4 w-4 mt-0.5 shrink-0 animate-spin" aria-hidden="true" />
              <div>
                <p className="font-semibold">Connecting to server… {server.elapsed}s</p>
                <p className="mt-1 text-[#718096]">
                  The server is starting up. Please wait a moment and you will be signed in automatically.
                </p>
              </div>
            </div>
          )}

          {process.env.NEXT_PUBLIC_DEMO_MODE === 'false' && server.status === 'ready' && server.wasAsleep && !error && (
            <div role="status" aria-live="polite" className="mb-4 p-3 bg-[#EBF5F0] border border-[#25845B]/30 rounded text-[#25845B] text-sm">
              The server is ready. {loginQueued || isLoading ? 'Signing you in…' : 'You can log in now.'}
            </div>
          )}

          {process.env.NEXT_PUBLIC_DEMO_MODE === 'false' && server.status === 'offline' && (
            <div role="alert" className="mb-4 p-3 bg-[#FDF1F0] border border-[#D9534F]/30 rounded text-[#D9534F] text-sm">
              <p className="font-semibold">The server isn&apos;t responding yet.</p>
              <button
                type="button"
                onClick={server.recheck}
                className="mt-2 font-semibold underline underline-offset-2 hover:text-[#C9302C]"
              >
                Try again
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-[#FDF1F0] border border-[#D9534F]/30 rounded text-[#D9534F] text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-[#263548] mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-lg text-[#263548] placeholder-[#718096] focus:outline-none focus:border-[#2457A7] focus:ring-2 focus:ring-[#EAF2FB] transition"
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-[#263548] mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-lg text-[#263548] placeholder-[#718096] focus:outline-none focus:border-[#2457A7] focus:ring-2 focus:ring-[#EAF2FB] transition"
                disabled={isLoading}
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-[#2457A7] hover:bg-[#1D4687] text-white font-semibold py-2.5 rounded-lg shadow-sm transition"
              disabled={isLoading || waiting}
            >
              {isLoading ? 'Signing in...' : waiting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Waiting for server…
                </span>
              ) : 'Sign in to Hospital Portal'}
            </Button>
          </form>

          {/* Demo Role Switcher — compiled and rendered ONLY in Demo Mode */}
          {DemoLoginPresets && (
            <DemoLoginPresets
              selectedEmail={email}
              isLoading={isLoading}
              onSelectPreset={handleSelectDemoPreset}
            />
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-white/70 text-xs mt-6">
          © 2026 HOPE Hospital &amp; Medical Centre, Karachi{process.env.NEXT_PUBLIC_DEMO_MODE !== 'false' ? ' · Demo Presentation Mode' : ''}
        </p>
      </div>
    </div>
  );
}
