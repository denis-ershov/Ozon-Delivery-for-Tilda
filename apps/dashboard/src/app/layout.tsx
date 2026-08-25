import React from 'react';
import './globals.css';
import { Sidebar } from '../components/Sidebar';

export const metadata = {
  title: 'Личный Кабинет — Ozon Delivery for Tilda',
  description: 'Панель управления доставкой Ozon, заказами и магазинами Tilda',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {children}
        </main>
      </body>
    </html>
  );
}
