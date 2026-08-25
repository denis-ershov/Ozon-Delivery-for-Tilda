'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';

export default function SettingsPage() {
  const [sites, setSites] = useState<any[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  
  // Режим интеграции (из архитектуры Ozon Logistics / Битрикс)
  const [integrationMode, setIntegrationMode] = useState<'auto_sku' | 'universal'>('auto_sku');
  
  // Габариты и вес по умолчанию (ВГХ)
  const [defaultWeightGrams, setDefaultWeightGrams] = useState('500');
  const [defaultLengthCm, setDefaultLengthCm] = useState('20');
  const [defaultWidthCm, setDefaultWidthCm] = useState('15');
  const [defaultHeightCm, setDefaultHeightCm] = useState('10');

  // Оформление и тарификация
  const [theme, setTheme] = useState('auto');
  const [defaultCity, setDefaultCity] = useState('Москва');
  const [fallbackMode, setFallbackMode] = useState('fixed');
  const [fixedPrice, setFixedPrice] = useState('350');
  const [freeThreshold, setFreeThreshold] = useState('5000');
  const [markup, setMarkup] = useState('0');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const list = await api.getSites();
        setSites(list || []);
        if (list && list.length > 0) {
          const site = list[0];
          setSelectedSiteId(site.id);
          const settings = await api.getSiteSettings(site.id);
          if (settings) {
            setTheme(settings.theme || 'auto');
            setDefaultCity(settings.defaultCity || 'Москва');
            setFallbackMode(settings.fallbackMode || 'fixed');
            setFixedPrice(String(settings.fixedDeliveryPrice || '350'));
            setFreeThreshold(String(settings.freeDeliveryThreshold || '5000'));
            setMarkup(String(settings.deliveryPriceMarkup || '0'));
            if (settings.integrationMode) setIntegrationMode(settings.integrationMode);
            if (settings.defaultWeightGrams) setDefaultWeightGrams(String(settings.defaultWeightGrams));
          }
        }
      } catch (err) {
        console.warn('Ошибка загрузки настроек:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSiteId) return;

    try {
      await api.updateSiteSettings(selectedSiteId, {
        theme,
        defaultCity,
        fallbackMode,
        fixedDeliveryPrice: Number(fixedPrice),
        freeDeliveryThreshold: Number(freeThreshold) || null,
        deliveryPriceMarkup: Number(markup) || 0,
        integrationMode,
        defaultWeightGrams: Number(defaultWeightGrams) || 500,
        defaultLengthCm: Number(defaultLengthCm) || 20,
        defaultWidthCm: Number(defaultWidthCm) || 15,
        defaultHeightCm: Number(defaultHeightCm) || 10,
        telemetryEnabled: true,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      alert(`Ошибка сохранения настроек: ${err.message}`);
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Параметры доставки и виджета Ozon
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Настройка режимов работы логистики, габаритов по умолчанию, оформления виджета на сайте Tilda и правил тарификации
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-emerald-50 text-emerald-800 text-sm rounded-2xl border border-emerald-200 font-semibold flex items-center gap-2 shadow-xs">
          <span>✅</span>
          <span>Настройки успешно сохранены и применены к виджету на сайте Тильды</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* БЛОК 1: Режим интеграции товаров */}
        <div className="dash-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span>⚙️</span> Режим работы каталога товаров
          </h2>
          <p className="text-xs text-slate-500">
            Выберите, как товары в корзине Тильды связываются с личным кабинетом Ozon:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => setIntegrationMode('auto_sku')}
              className={`p-4 rounded-2xl border-2 cursor-pointer transition ${
                integrationMode === 'auto_sku'
                  ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">1. С привязкой к Ozon SKU</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  FBS / FBO
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Автоматическая отправка заявки в кабинет Ozon. Товары в Тильде должны содержать Ozon SKU. Проверяется остаток на складах Ozon.
              </p>
            </div>

            <div
              onClick={() => setIntegrationMode('universal')}
              className={`p-4 rounded-2xl border-2 cursor-pointer transition ${
                integrationMode === 'universal'
                  ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">2. Универсальный (Любые товары)</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Без Ozon ID
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Позволяет отправлять любые товары на сайте через ПВЗ Ozon. Расчет тарифа и выбор ПВЗ работает автоматически, а отправка регистрируется продавцом.
              </p>
            </div>
          </div>
        </div>

        {/* БЛОК 2: Габариты и вес посылки по умолчанию */}
        <div className="dash-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span>📦</span> Вес и габариты по умолчанию (ВГХ)
          </h2>
          <p className="text-xs text-slate-500">
            Используются для точного расчета стоимости доставки Ozon API (`/v2/delivery/checkout`), если в товарах Тильды не заданы точные размеры:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Вес посылки (г)
              </label>
              <input
                type="number"
                value={defaultWeightGrams}
                onChange={(e) => setDefaultWeightGrams(e.target.value)}
                placeholder="500"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-blue-500 bg-slate-50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Длина (см)
              </label>
              <input
                type="number"
                value={defaultLengthCm}
                onChange={(e) => setDefaultLengthCm(e.target.value)}
                placeholder="20"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-blue-500 bg-slate-50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Ширина (см)
              </label>
              <input
                type="number"
                value={defaultWidthCm}
                onChange={(e) => setDefaultWidthCm(e.target.value)}
                placeholder="15"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-blue-500 bg-slate-50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Высота (см)
              </label>
              <input
                type="number"
                value={defaultHeightCm}
                onChange={(e) => setDefaultHeightCm(e.target.value)}
                placeholder="10"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-blue-500 bg-slate-50 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* БЛОК 3: Оформление и тарификация */}
        <div className="dash-card p-6 space-y-6">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span>🎨</span> Оформление и правила тарифов
          </h2>

          {/* Тема оформления */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
              Цветовая тема виджета
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'light', label: 'Светлая', desc: 'Для белых и светлых сайтов' },
                { id: 'dark', label: 'Темная', desc: 'Для сайтов с темным фоном' },
                { id: 'auto', label: 'Автоматическая', desc: 'По теме операционной системы' },
              ].map((t) => (
                <div
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`p-4 border rounded-xl cursor-pointer transition ${
                    theme === t.id
                      ? 'border-blue-600 bg-blue-50/50 shadow-2xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <p className="font-semibold text-sm text-slate-900">{t.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{t.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Город по умолчанию */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
              Город по умолчанию при открытии карты
            </label>
            <input
              type="text"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition"
              value={defaultCity}
              onChange={(e) => setDefaultCity(e.target.value)}
              placeholder="Например: Москва"
            />
          </div>

          {/* Резервное поведение при сбое Озон API */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
              Резервный режим (если серверы Озона временно недоступны)
            </label>
            <select
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none bg-white focus:border-blue-500"
              value={fallbackMode}
              onChange={(e) => setFallbackMode(e.target.value)}
            >
              <option value="fixed">Фиксированная стоимость доставки (Рекомендуется)</option>
              <option value="deferred">Отложенный расчет (стоимость 0 ₽, согласование по телефону)</option>
              <option value="block">Блокировать оформление заказа до восстановления связи</option>
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              Позволяет магазину не терять покупателей даже во время регламентных работ на стороне маркетплейса
            </p>
          </div>

          {/* Фиксированная стоимость */}
          {fallbackMode === 'fixed' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                Фиксированная стоимость доставки в резервном режиме (в рублях)
              </label>
              <input
                type="number"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition"
                value={fixedPrice}
                onChange={(e) => setFixedPrice(e.target.value)}
              />
            </div>
          )}

          {/* Бесплатная доставка */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
              Порог бесплатной доставки (в рублях, укажите 0 для отключения)
            </label>
            <input
              type="number"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition"
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(e.target.value)}
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Если сумма корзины превышает этот порог, доставка для покупателя становится 0 ₽
            </p>
          </div>

          {/* Наценка на доставку */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
              Наценка магазина на доставку (в рублях, прибавляется к тарифу Озона)
            </label>
            <input
              type="number"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition"
              value={markup}
              onChange={(e) => setMarkup(e.target.value)}
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Используется для компенсации затрат на упаковку и доставку до пункта приема
            </p>
          </div>

          {/* Правила и ограничения сервиса */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <span>⚠️</span> Ограничения сервиса Ozon Доставка:
            </p>
            <ul className="list-disc list-inside space-y-1 text-amber-800 text-[11px]">
              <li>Доставка осуществляется исключительно в пункты выдачи (ПВЗ) и постаматы Ozon Box (курьерская доставка до двери не поддерживается).</li>
              <li>Сервис работает только на территории РФ с номерами телефонов покупателей в формате РФ (+7).</li>
              <li>В автоматическом режиме товары в заказе распределяются по складам FBS / FBO согласно каталогу Ozon.</li>
            </ul>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition shadow-md shadow-blue-500/20"
            >
              Сохранить параметры
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
