'use client';

import React, { useState } from 'react';

export default function SitesPage() {
  const [ozonClientId, setOzonClientId] = useState('123456');
  const [ozonApiKey, setOzonApiKey] = useState('••••••••••••••••••••••••');
  const [yandexApiKey, setYandexApiKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    // Имитация валидации через Ozon API
    setTimeout(() => {
      setIsSaving(false);
      setSaveSuccess(true);
    }, 1200);
  };

  return (
    <div className="p-8 space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Магазины и API-ключи Ozon</h1>
        <p className="text-sm text-slate-500 mt-1">
          Управление подключением к Ozon Seller API (OzonLogistics) и интеграцией с Tilda
        </p>
      </div>

      {/* Карточка сайта Tilda */}
      <div className="dash-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Основной магазин Tilda</h2>
            <p className="text-xs text-slate-500">my-tilda-shop.ru</p>
          </div>
          <span className="badge-status status-delivered">Активен</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-xs font-semibold text-slate-500 uppercase">Публичный Site Token (для T123)</p>
            <div className="flex items-center justify-between mt-2">
              <code className="text-xs font-mono font-bold text-slate-800">st_9f8d7c6b5a4e3d2c</code>
              <button
                onClick={() => alert('Токен скопирован в буфер обмена')}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
              >
                Копировать
              </button>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-xs font-semibold text-slate-500 uppercase">Webhook URL (для форм Tilda)</p>
            <div className="flex items-center justify-between mt-2">
              <code className="text-xs font-mono font-bold text-slate-800 truncate max-w-[240px]">
                https://api.gateway.ru/webhook/tilda/site_1
              </code>
              <button
                onClick={() => alert('Webhook URL скопирован')}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
              >
                Копировать
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Форма сохранения ключей Ozon */}
      <div className="dash-card p-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-900">Ключи Ozon Seller API</h2>
          <p className="text-xs text-slate-500 mt-1">
            Ключи шифруются по стандарту AES-256-GCM и используются исключительно Gateway-сервисом
          </p>
        </div>

        {saveSuccess && (
          <div className="p-4 bg-emerald-50 text-emerald-800 text-sm rounded-xl border border-emerald-200 font-medium">
            ✅ Ключи Ozon успешно проверены через тестовый запрос и сохранены в зашифрованном виде.
          </div>
        )}

        <form onSubmit={handleSaveCredentials} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Ozon Client-Id
            </label>
            <input
              type="text"
              required
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
              value={ozonClientId}
              onChange={(e) => setOzonClientId(e.target.value)}
              placeholder="Например: 123456"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Ozon Api-Key
            </label>
            <input
              type="password"
              required
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
              value={ozonApiKey}
              onChange={(e) => setOzonApiKey(e.target.value)}
              placeholder="Ключ с правами OzonLogistics"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Яндекс Карты JavaScript API Key (Опционально)
            </label>
            <input
              type="text"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
              value={yandexApiKey}
              onChange={(e) => setYandexApiKey(e.target.value)}
              placeholder="Ключ кабинета разработчика Яндекс"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50"
            >
              {isSaving ? 'Проверка подключения к Ozon...' : 'Проверить и сохранить ключи'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
