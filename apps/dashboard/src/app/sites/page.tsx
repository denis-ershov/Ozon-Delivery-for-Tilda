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
      console.warn('Ошибка загрузки магазинов:', err);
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
      setSaveSuccess('Ключи Озона успешно проверены через тестовый запрос к API Озон Доставки и безопасно сохранены.');
      loadSites();
    } catch (err: any) {
      setSaveError(err.message || 'Ошибка валидации ключей доступа к Озон API');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Подключение сайтов и API-ключи Озона
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
          Управление доступом к службам Озон Доставки и привязка к интернет-магазинам на Тильде
        </p>
      </div>

      {/* Карточка магазина */}
      {currentSite && (
        <div className="dash-card p-5 sm:p-6 space-y-5 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">{currentSite.name}</h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {currentSite.domain ? `Домен: ${currentSite.domain}` : 'Основной магазин Тильды'}
              </p>
            </div>
            <span
              className={`badge-status inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                currentSite.hasOzonCredentials
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  currentSite.hasOzonCredentials ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              ></span>
              {currentSite.hasOzonCredentials
                ? 'Ключи Озона подключены'
                : 'Требуется ввод ключей Озона'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Ключ интеграции виджета (для блока T123)
              </p>
              <div className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                <code className="text-xs font-mono font-bold text-slate-800 truncate">
                  {currentSite.siteToken}
                </code>
                <button
                  onClick={() => {
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(currentSite.siteToken);
                      alert('Ключ виджета скопирован в буфер обмена');
                    }
                  }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 shrink-0 px-2 py-1 bg-blue-50 rounded-lg"
                >
                  Копировать
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Секрет для Webhook в Тильде
              </p>
              <div className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                <code className="text-xs font-mono font-bold text-slate-800 truncate">
                  {currentSite.webhookSecret}
                </code>
                <button
                  onClick={() => {
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(currentSite.webhookSecret);
                      alert('Секрет Webhook скопирован в буфер обмена');
                    }
                  }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 shrink-0 px-2 py-1 bg-blue-50 rounded-lg"
                >
                  Копировать
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Форма ввода API ключей Ozon */}
      <form onSubmit={handleSaveCredentials} className="dash-card p-5 sm:p-6 space-y-5 bg-white border border-slate-200 rounded-3xl shadow-sm">
        <div>
          <h2 className="text-base font-black text-slate-900">
            Учетные данные продавца Ozon Seller API
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Получите в личном кабинете продавца Озон: <strong>Настройки &rarr; API ключи</strong>
          </p>
        </div>

        {saveSuccess && (
          <div className="p-4 bg-emerald-50 text-emerald-800 text-xs sm:text-sm rounded-2xl border border-emerald-200 font-semibold flex items-center gap-2">
            <span>✅</span>
            <span>{saveSuccess}</span>
          </div>
        )}

        {saveError && (
          <div className="p-4 bg-rose-50 text-rose-800 text-xs sm:text-sm rounded-2xl border border-rose-200 font-semibold flex items-center gap-2">
            <span>❌</span>
            <span>{saveError}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Идентификатор клиента Озон (Client ID)
            </label>
            <input
              type="text"
              required
              placeholder="Например: 123456"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition font-medium min-h-[44px]"
              value={ozonClientId}
              onChange={(e) => setOzonClientId(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Секретный ключ API (API Key)
            </label>
            <input
              type="password"
              required
              placeholder="Вставьте сгенерированный API-ключ Озона..."
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition font-medium min-h-[44px]"
              value={ozonApiKey}
              onChange={(e) => setOzonApiKey(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Персональный ключ Яндекс Карт (опционально)
            </label>
            <input
              type="text"
              placeholder="Оставьте пустым для использования ключа шлюза по умолчанию"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition font-medium min-h-[44px]"
              value={yandexApiKey}
              onChange={(e) => setYandexApiKey(e.target.value)}
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-xl transition shadow-md shadow-blue-500/20 disabled:opacity-50 min-h-[44px]"
          >
            {isSaving ? 'Проверка и сохранение...' : 'Проверить и сохранить ключи'}
          </button>
        </div>
      </form>
    </div>
  );
}
