import React from 'react';
import './globals.css';
import { DashboardLayoutClient } from '../components/DashboardLayoutClient';

export const metadata = {
  title: 'Личный кабинет продавца — Озон Доставка для Тильды',
  description: 'Панель управления заказами Озон Доставки, пунктами выдачи и магазинами Тильды',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="flex min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
        <DashboardLayoutClient>{children}</DashboardLayoutClient>
      </body>
    </html>
  );
}
