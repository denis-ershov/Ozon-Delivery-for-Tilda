'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/', label: 'Сводка и метрики', icon: '📊' },
  { href: '/orders', label: 'Заказы и трекинг', icon: '📦' },
  { href: '/sites', label: 'Магазины и ключи', icon: '🏪' },
  { href: '/settings', label: 'Настройки виджета', icon: '⚙️' },
  { href: '/webhooks', label: 'Журнал Webhook', icon: '⚡' },
  { href: '/analytics', label: 'Воронка доставки', icon: '📈' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-slate-200 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg">
          O
        </div>
        <div>
          <h1 className="font-bold text-slate-900 leading-tight">Ozon Delivery</h1>
          <p className="text-xs text-slate-500">for Tilda Publishing</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-blue-50 text-blue-600 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-xs">
            П
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-slate-800 truncate">Продавец Ozon</p>
            <p className="text-[11px] text-slate-500 truncate">seller@store.ru</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
