'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function DashboardOverviewPage() {
  const [stats, setStats] = useState({
    totalOrders: 142,
    deliveredOrders: 98,
    inTransitOrders: 36,
    errorOrders: 8,
    totalDeliveryRevenue: 49700,
    averageDeliveryPrice: 350,
  });

  return (
    <div className="p-8 space-y-8 max-w-7xl">
      {/* Заголовок */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Сводка по доставкам Ozon</h1>
          <p className="text-sm text-slate-500 mt-1">
            Аналитика в реальном времени по всем подключенным магазинам Tilda
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/orders"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition"
          >
            Все заказы &rarr;
          </Link>
        </div>
      </div>

      {/* KPI карточки */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="dash-card p-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Всего заказов</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.totalOrders}</p>
          <p className="text-xs text-emerald-600 font-medium mt-2">↑ 18% за последнюю неделю</p>
        </div>

        <div className="dash-card p-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">В пути / В ПВЗ</p>
          <p className="text-3xl font-bold text-indigo-600 mt-2">{stats.inTransitOrders}</p>
          <p className="text-xs text-slate-500 mt-2">Активные отправления</p>
        </div>

        <div className="dash-card p-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Успешно выдано</p>
          <p className="text-3xl font-bold text-emerald-600 mt-2">{stats.deliveredOrders}</p>
          <p className="text-xs text-slate-500 mt-2">Покупатели забрали товар</p>
        </div>

        <div className="dash-card p-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Требуют внимания</p>
          <p className="text-3xl font-bold text-rose-600 mt-2">{stats.errorOrders}</p>
          <p className="text-xs text-rose-600 font-medium mt-2">Ошибки создания в Ozon</p>
        </div>
      </div>

      {/* Быстрый доступ и статус интеграции */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="dash-card p-6 lg:col-span-2 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Инструкция быстрого подключения к Tilda</h2>
          <div className="space-y-3 text-sm text-slate-600">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="font-semibold text-slate-900">1. Вставка виджета (Блок T123 на странице корзины)</p>
              <pre className="mt-2 p-3 bg-slate-900 text-slate-100 rounded-lg text-xs overflow-x-auto">
{`<div id="ozon-delivery-root"></div>
<script 
  src="https://cdn.yourdomain.com/ozon-delivery.min.js" 
  data-site-token="st_your_site_token_here"
  data-gateway-url="https://api.yourdomain.com">
</script>`}
              </pre>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="font-semibold text-slate-900">2. Настройка Webhook в Tilda</p>
              <p className="text-xs text-slate-500 mt-1">
                Перейдите в Сайт &rarr; Настройки сайта &rarr; Формы &rarr; Добавить Webhook:
              </p>
              <p className="mt-2 text-xs font-mono bg-white p-2 rounded border border-slate-200 text-blue-600 font-semibold">
                https://api.yourdomain.com/webhook/tilda/your_site_id
              </p>
            </div>
          </div>
        </div>

        <div className="dash-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Статус сервисов</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-sm text-slate-700 font-medium">Ozon Seller API</span>
              <span className="badge-status status-delivered">Работает штатно</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-sm text-slate-700 font-medium">Tilda Webhooks</span>
              <span className="badge-status status-delivered">Принимаются</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <span className="text-sm text-slate-700 font-medium">Redis Кеш ПВЗ</span>
              <span className="badge-status status-delivered">Активен (1542 ПВЗ)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
