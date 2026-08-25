'use client';

import React from 'react';

export default function AnalyticsPage() {
  const funnelSteps = [
    { label: '1. Загрузка виджета в корзине Тильды', count: 1240, percent: 100 },
    { label: '2. Открытие интерактивной карты пунктов выдачи', count: 680, percent: 55 },
    { label: '3. Выбор конкретного ПВЗ или постамата', count: 420, percent: 34 },
    { label: '4. Успешное оформление и регистрация заказа', count: 310, percent: 25 },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Аналитика воронки оформления доставки
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
          Метрики взаимодействия покупателей с виджетом выбора доставки на этапах корзины
        </p>
      </div>

      {/* Воронка */}
      <div className="dash-card p-5 sm:p-6 space-y-6 bg-white border border-slate-200 rounded-3xl shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Воронка конверсии покупателей в выбор Озон Доставки
          </h2>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full self-start sm:self-auto">
            Конверсия в заказ: 25%
          </span>
        </div>

        <div className="space-y-5">
          {funnelSteps.map((step, idx) => (
            <div key={idx} className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:justify-between text-xs font-bold text-slate-700 gap-1">
                <span>{step.label}</span>
                <span className="text-blue-600 font-mono">
                  {step.count.toLocaleString('ru-RU')} ({step.percent}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5">
                <div
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full rounded-full transition-all duration-700"
                  style={{ width: `${step.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Популярные города и типы ПВЗ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="dash-card p-5 sm:p-6 space-y-4 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <h2 className="text-base font-black text-slate-900">География заказов</h2>
          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="font-semibold text-slate-800">Москва и область</span>
              <span className="font-black text-slate-900">54% (168)</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="font-semibold text-slate-800">Санкт-Петербург</span>
              <span className="font-black text-slate-900">22% (68)</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="font-semibold text-slate-800">Казань</span>
              <span className="font-black text-slate-900">11% (34)</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="font-semibold text-slate-800">Екатеринбург</span>
              <span className="font-black text-slate-900">8% (25)</span>
            </div>
          </div>
        </div>

        <div className="dash-card p-5 sm:p-6 space-y-4 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <h2 className="text-base font-black text-slate-900">Типы пунктов самовывоза</h2>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-100/80 space-y-1">
              <div className="flex justify-between items-center">
                <span className="font-bold text-blue-950">ПВЗ Озон (с примеркой)</span>
                <span className="font-black text-blue-900 text-base">76%</span>
              </div>
              <p className="text-[11px] text-blue-700 font-medium">Покупатели предпочитают возможность примерки и проверки товара</p>
            </div>

            <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-100/80 space-y-1">
              <div className="flex justify-between items-center">
                <span className="font-bold text-amber-950">Постаматы Озон Box</span>
                <span className="font-black text-amber-900 text-base">24%</span>
              </div>
              <p className="text-[11px] text-amber-700 font-medium">Бесконтактное получение заказов в шаговой доступности 24/7</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
