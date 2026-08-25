'use client';

import React, { useState } from 'react';

export default function SettingsPage() {
  const [theme, setTheme] = useState('auto');
  const [fallbackMode, setFallbackMode] = useState('fixed');
  const [fixedPrice, setFixedPrice] = useState('350');
  const [freeThreshold, setFreeThreshold] = useState('5000');
  const [markup, setMarkup] = useState('0');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-8 space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Настройки доставки и виджета</h1>
        <p className="text-sm text-slate-500 mt-1">
          Конфигурация отображения в корзине Tilda, правил расчета и fallback поведения
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-emerald-50 text-emerald-800 text-sm rounded-xl border border-emerald-200 font-medium">
          ✅ Настройки успешно сохранены и применены к виджету
        </div>
      )}

      <form onSubmit={handleSave} className="dash-card p-6 space-y-6">
        {/* Тема оформления */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
            Тема оформления виджета
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'light', label: 'Светлая', desc: 'Для светлых сайтов' },
              { id: 'dark', label: 'Темная', desc: 'Для темных тем' },
              { id: 'auto', label: 'Авто', desc: 'По теме системы' },
            ].map((t) => (
              <div
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`p-4 border rounded-xl cursor-pointer transition ${
                  theme === t.id
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <p className="font-semibold text-sm text-slate-900">{t.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Fallback поведение при сбое Ozon API */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
            Режим Fallback (при недоступности API Ozon)
          </label>
          <select
            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none bg-white focus:border-blue-500"
            value={fallbackMode}
            onChange={(e) => setFallbackMode(e.target.value)}
          >
            <option value="fixed">Фиксированная стоимость доставки (Рекомендуется)</option>
            <option value="deferred">Отложенный расчет (стоимость 0 ₽, согласование по телефону)</option>
            <option value="block">Блокировать оформление заказа</option>
          </select>
        </div>

        {/* Фиксированная стоимость доставки */}
        {fallbackMode === 'fixed' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Фиксированная стоимость доставки в режиме Fallback (₽)
            </label>
            <input
              type="number"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
              value={fixedPrice}
              onChange={(e) => setFixedPrice(e.target.value)}
            />
          </div>
        )}

        {/* Порог бесплатной доставки */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Бесплатная доставка от суммы заказа (₽, оставьте 0 если отключено)
          </label>
          <input
            type="number"
            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
            value={freeThreshold}
            onChange={(e) => setFreeThreshold(e.target.value)}
          />
        </div>

        {/* Наценка на доставку */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Наценка на доставку Ozon (₽, прибавляется к тарифу Ozon)
          </label>
          <input
            type="number"
            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
            value={markup}
            onChange={(e) => setMarkup(e.target.value)}
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition"
          >
            Сохранить настройки
          </button>
        </div>
      </form>
    </div>
  );
}
