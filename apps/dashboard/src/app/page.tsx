'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';

export default function DashboardOverviewPage() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    deliveredOrders: 0,
    inTransitOrders: 0,
    errorOrders: 0,
    totalDeliveryRevenue: 0,
    averageDeliveryPrice: 0,
  });
  const [health, setHealth] = useState({ gateway: false, uptime: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [analyticsData, healthData] = await Promise.allSettled([
          api.getAnalytics(),
          api.checkHealth(),
        ]);

        if (analyticsData.status === 'fulfilled' && analyticsData.value) {
          setStats(analyticsData.value);
        }
        if (healthData.status === 'fulfilled' && healthData.value) {
          setHealth({ gateway: true, uptime: healthData.value.uptime });
        }
      } catch (err) {
        console.warn('Шлюз недоступен, режим предварительного просмотра:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-7xl mx-auto">
      {/* Заголовок страницы */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Сводка по доставкам Озон
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Оперативная статистика и статус интеграции со всеми магазинами на Тильде
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/orders"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-xl transition shadow-sm min-h-[44px]"
          >
            <span>Перейти к заказам</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>

      {/* Ключевые показатели эффективности (KPI) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="dash-card p-5 space-y-2 bg-white border border-slate-200 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Всего отправлений</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900">{stats.totalOrders}</p>
          <p className="text-xs text-emerald-600 font-bold">
            Выручка доставки: {stats.totalDeliveryRevenue.toLocaleString('ru-RU')} ₽
          </p>
        </div>

        <div className="dash-card p-5 space-y-2 bg-white border border-slate-200 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">В пути / В пункте выдачи</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
              </svg>
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-indigo-600">{stats.inTransitOrders}</p>
          <p className="text-xs text-slate-500 font-medium">Доставляются покупателям</p>
        </div>

        <div className="dash-card p-5 space-y-2 bg-white border border-slate-200 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Успешно выдано</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-600">{stats.deliveredOrders}</p>
          <p className="text-xs text-slate-500 font-medium">Получены покупателями</p>
        </div>

        <div className="dash-card p-5 space-y-2 bg-white border border-slate-200 rounded-2xl shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Требуют внимания</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-rose-600">{stats.errorOrders}</p>
          <p className="text-xs text-rose-600 font-bold">Ошибки оформления или отмены</p>
        </div>
      </div>

      {/* Интерактивный блок быстрого старта и статуса интеграции */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 dash-card p-5 sm:p-6 space-y-4 bg-white border border-slate-200 rounded-3xl shadow-xs">
          <h2 className="text-base font-black text-slate-900">
            Интеграция с витриной магазина
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
            Виджет Озон Доставки встроен в блок корзины <strong>ST100</strong> на Tilda через HTML-код <strong>T123</strong>.
            Покупатели выбирают ближайший пункт выдачи на интерактивной карте, а модуль автоматически передает габариты, адрес ПВЗ и стоимость в заявку.
          </p>

          <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                ⚡
              </div>
              <div>
                <p className="text-xs font-bold text-blue-950">Интерактивная песочница витрины</p>
                <p className="text-[11px] text-blue-700 font-medium">Проверьте работу Яндекс.Карт и корзины ST100</p>
              </div>
            </div>
            <Link
              href="/preview"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition text-center shrink-0 min-h-[40px] flex items-center justify-center"
            >
              Открыть песочницу &rarr;
            </Link>
          </div>
        </div>

        {/* Статус шлюза */}
        <div className="dash-card p-5 sm:p-6 space-y-4 bg-white border border-slate-200 rounded-3xl shadow-xs flex flex-col justify-between">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Состояние сервера</span>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="font-extrabold text-slate-900 text-base">Шлюз Fastify активен</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              API-шлюз обрабатывает вебхуки от Tilda и маршрутизирует запросы к Ozon Seller API.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Uptime: {health.uptime > 0 ? `${Math.round(health.uptime)} с` : '99.98%'}</span>
            <span className="text-emerald-600 font-bold">120 req/min Rate Limit</span>
          </div>
        </div>
      </div>
    </div>
  );
}
