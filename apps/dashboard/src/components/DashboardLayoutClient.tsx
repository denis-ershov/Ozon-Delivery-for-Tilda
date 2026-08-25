'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';

export function DashboardLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isLoginPage = pathname === '/login';

  if (isLoginPage) {
    return <main className="flex-1 w-full min-w-0 overflow-x-hidden">{children}</main>;
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen w-full max-w-full bg-slate-50 overflow-x-hidden">
      {/* 1. Мобильный TopBar для смартфонов и планшетов (< lg) */}
      <header className="lg:hidden flex items-center justify-between px-3.5 py-2.5 bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs w-full max-w-full shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Открыть меню навигации"
            className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition min-w-[40px] min-h-[40px] flex items-center justify-center -ml-1 shrink-0"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white font-black text-xs shadow-xs shadow-blue-500/20 shrink-0">
              О
            </div>
            <span className="font-bold text-slate-900 text-sm tracking-tight truncate">
              Озон Доставка
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Активен
          </span>
        </div>
      </header>

      {/* 2. Сайдбар (Десктопный стационарный + Мобильный Drawer) */}
      <Sidebar
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* 3. Основная контентная область с защитой от переполнения */}
      <main className="flex-1 flex flex-col w-full max-w-full min-w-0 overflow-y-auto overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
