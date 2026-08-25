'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';

export default function SitesPage() {
  const [sites, setSites] = useState<any[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [ozonClientId, setOzonClientId] = useState('');
  const [ozonApiKey, setOzonApiKey] = useState('');
  const [yandexApiKey, setYandexApiKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadSites = async () => {
    try {
      const list = await api.getSites();
      setSites(list || []);
      if (list && list.length > 0 && !selectedSiteId) {
        setSelectedSiteId(list[0].id);
      }
    } catch (err) {
      console.warn('Could not load sites from API:', err);
    }
  };

  useEffect(() => {
    loadSites();
  }, []);

  const currentSite = sites.find((s) => s.id === selectedSiteId) || sites[0];

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSite) return;

    setIsSaving(true);
    setSaveSuccess(null);
    setSaveError(null);

    try {
      await api.saveSiteCredentials(currentSite.id, {
        ozonClientId: ozonClientId.trim(),
        ozonApiKey: ozonApiKey.trim(),
        yandexMapsApiKey: yandexApiKey.trim() || undefined,
      });
      setSaveSuccess('Ключи Ozon успешно проверены через тестовый запрос к Ozon API и сохранены.');
      loadSites();
    } catch (err: any) {
      setSaveError(err.message || 'Ошибка валидации ключей Ozon API');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Магазины и API-ключи Ozon</h1>
        <p className="text-sm text-slate-500 mt-1">
          Управление подключением к Ozon Seller API (OzonLogistics) и интеграцией с Tilda
        </p>
      </div>

      {/* Карточка магазина */}
      {currentSite && (
        <div className="dash-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">{currentSite.name}</h2>
              <p className="text-xs text-slate-500">{currentSite.domain || 'Домен не указан'}</p>
            </div>
            <span className={`badge-status ${currentSite.hasOzonCredentials ? 'status-delivered' : 'status-new'}`}>
              {currentSite.hasOzonCredentials ? 'Ключи Ozon активны' : 'Требуется настройка ключей'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs font-semibold text-slate-500 uppercase">Публичный Site Token (для блока T123)</p>
              <div className="flex items-center justify-between mt-2">
                <code className="text-xs font-mono font-bold text-slate-800">{currentSite.siteToken}</code>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(currentSite.siteToken);
                    alert('Токен скопирован в буфер обмена');
                  }}
                  className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
                >
                  Копировать
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs font-semibold text-slate-500 uppercase">Webhook URL (для форм Tilda ST100)</p>
              <div className="flex items-center justify-between mt-2">
                <code className="text-xs font-mono font-bold text-slate-800 truncate max-w-[240px]">
                  {`http://localhost:3001/webhook/tilda/${currentSite.id}`}
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`http://localhost:3001/webhook/tilda/${currentSite.id}`);
                    alert('Webhook URL скопирован');
                  }}
                  className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
                >
                  Копировать
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
            ✅ {saveSuccess}
          </div>
        )}

        {saveError && (
          <div className="p-4 bg-rose-50 text-rose-800 text-sm rounded-xl border border-rose-200 font-medium">
            ⚠️ {saveError}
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
              Ozon Api-Key (права OzonLogistics)
            </label>
            <input
              type="password"
              required
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
              value={ozonApiKey}
              onChange={(e) => setOzonApiKey(e.target.value)}
              placeholder="Вставьте Api-Key продавца Ozon"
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
              {isSaving ? 'Проверка подключения к Ozon API...' : 'Проверить и сохранить ключи'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
