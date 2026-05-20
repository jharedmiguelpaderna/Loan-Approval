'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';

export function AppShell({ children }: { children: ReactNode }) {
  const [champion, setChampion] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const read = () => setChampion(localStorage.getItem('championModel'));
    read();
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'championModel') read();
    };
    const onChampionEvent = (e: Event) => {
      // support CustomEvent and plain Event
      try {
        const detail = (e as CustomEvent).detail;
        setChampion(detail ?? localStorage.getItem('championModel'));
      } catch {
        read();
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('championModel', onChampionEvent as EventListener);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return (
    <div className="min-h-screen bg-transparent text-slate-900">
      <header className="sticky top-0 z-20 border-b border-amber-100 bg-white/80 px-5 py-4 backdrop-blur-xl sm:px-6 lg:px-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-md shadow-amber-200/60">
              <Sparkles size={20} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-700">Loan Risk Assessment</p>
              <p className="mt-1 text-sm text-slate-500">Single-page corporate workspace</p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 sm:flex">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            {champion ? `${champion} is the champion model` : 'Awaiting model training...'}
          </div>
        </div>
      </header>

      <main className="px-5 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}