'use client';

import React from 'react';

export default function AnalyticsPage() {
  const funnelSteps = [
    { label: '1. Открытие корзины / виджета', count: 1240, percent: 100 },
    { label: '2. Открытие окна выбора ПВЗ', count: 680, percent: 55 },
    { label: '3. Выбор конкретного ПВЗ на карте', count: 420, percent: 34 },
    { label: '4. Успешное оформление заказа', count: 310, percent: 25 },
  ];

  return (
    <div className="p-8 space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Воронка конверсии и аналитика доставки</h1>
        <p className="text-sm text-slate-500 mt-1">
          Метрики прохождения покупателями этапов выбора доставки в корзине Tilda
        </p>
      </div>

      {/* Шаги воронки */}
      <div className="dash-card p-6 space-y-6">
        <h2 className="text-base font-bold text-slate-900">Воронка выбора способа Ozon Доставки</h2>
        <div className="space-y-4">
          {funnelSteps.map((step, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>{step.label}</span>
                <span>
                  {step.count} ({step.percent}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${step.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Популярные города */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="dash-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Топ городов по заказам</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
              <span className="font-medium text-slate-800">Москва и МО</span>
              <span className="font-bold text-slate-900">54% (168 заказов)</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
              <span className="font-medium text-slate-800">Санкт-Петербург</span>
              <span className="font-bold text-slate-900">22% (68 заказов)</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
              <span className="font-medium text-slate-800">Казань</span>
              <span className="font-bold text-slate-900">11% (34 заказа)</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
              <span className="font-medium text-slate-800">Екатеринбург</span>
              <span className="font-bold text-slate-900">8% (25 заказов)</span>
            </div>
          </div>
        </div>

        <div className="dash-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Типы пунктов выдачи</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center p-3 bg-blue-50/60 rounded-xl border border-blue-100">
              <span className="font-medium text-blue-900">ПВЗ Ozon (с примеркой)</span>
              <span className="font-bold text-blue-900">76%</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-amber-50/60 rounded-xl border border-amber-100">
              <span className="font-medium text-amber-900">Постаматы Ozon Box</span>
              <span className="font-bold text-amber-900">24%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
