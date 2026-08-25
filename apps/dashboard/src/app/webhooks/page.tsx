'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';

interface WebhookLog {
  id: string;
  tranId: string;
  ip: string;
  status: 'SUCCESS' | 'ERROR' | 'ALREADY_PROCESSED';
  createdAt: string;
  payload: any;
}

export default function WebhooksPage() {
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<WebhookLog | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const list = await api.getWebhooks();
      setLogs(list || []);
    } catch (err) {
      console.warn('Ошибка загрузки журнала вебхуков:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleRetry = async (logId: string) => {
    try {
      await api.retryWebhook(logId);
      alert('Повторная обработка уведомления успешно запущена');
      loadLogs();
    } catch (err: any) {
      alert(`Ошибка повторной отправки: ${err.message}`);
    }
  };

  const getStatusBadge = (status: WebhookLog['status']) => {
    switch (status) {
      case 'SUCCESS':
        return (
          <span className="badge-status status-delivered inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            Успешно
          </span>
        );
      case 'ALREADY_PROCESSED':
        return (
          <span className="badge-status status-created inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            Дубликат
          </span>
        );
      case 'ERROR':
      default:
        return (
          <span className="badge-status status-error inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
            Ошибка
          </span>
        );
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Журнал входящих уведомлений от Тильды
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Аудит входящих заявок из корзины ST100 и автоматическая регистрация в Озоне
          </p>
        </div>
        <button
          onClick={loadLogs}
          aria-label="Обновить журнал уведомлений"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 shadow-2xs transition min-h-[44px]"
        >
          <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>Обновить журнал</span>
        </button>
      </div>

      {/* 1. Мобильный карточный вид (Правило 10) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-slate-500 font-medium">Загрузка журнала...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
            <p className="text-sm font-bold">Уведомления еще не поступали</p>
            <p className="text-xs text-slate-400 mt-1">Оформите тестовый заказ в корзине</p>
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-extrabold text-slate-900 text-sm">№ {log.tranId}</span>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">{log.createdAt}</p>
                </div>
                {getStatusBadge(log.status)}
              </div>

              <div className="text-xs text-slate-500 font-mono">
                IP: {log.ip}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setSelectedLog(log)}
                  className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition min-h-[40px]"
                >
                  Содержимое
                </button>
                <button
                  onClick={() => handleRetry(log.id)}
                  className="flex-1 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition min-h-[40px]"
                >
                  Повторить
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 2. Десктопная таблица для MacBook Air 13", Pro и больших мониторов */}
      <div className="hidden md:block dash-card overflow-hidden bg-white border border-slate-200 rounded-3xl shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/80 border-b border-slate-200/80 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="p-4">Время получения</th>
                <th className="p-4">Номер заказа в Тильде</th>
                <th className="p-4">Сетевой адрес (IP)</th>
                <th className="p-4">Результат обработки</th>
                <th className="p-4 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-xs font-medium text-slate-500">Загрузка журнала уведомлений...</p>
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-slate-400">
                    <p className="text-sm font-medium text-slate-600">Уведомления еще не поступали</p>
                    <p className="text-xs text-slate-400 mt-1">Оформите тестовый заказ в корзине Тильды</p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4 font-mono text-xs text-slate-700">{log.createdAt}</td>
                    <td className="p-4 font-bold text-slate-900">№ {log.tranId}</td>
                    <td className="p-4 font-mono text-xs text-slate-500">{log.ip}</td>
                    <td className="p-4">{getStatusBadge(log.status)}</td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition min-h-[38px]"
                      >
                        Содержимое
                      </button>
                      <button
                        onClick={() => handleRetry(log.id)}
                        className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition min-h-[38px]"
                      >
                        Повторить
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Модальное окно просмотра полезной нагрузки (JSON Payload) */}
      {selectedLog && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col border border-slate-100 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">
                Полезная нагрузка заявки № {selectedLog.tranId}
              </h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-lg transition"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 bg-slate-950 rounded-2xl p-4 overflow-y-auto font-mono text-xs text-slate-200">
              <pre>{JSON.stringify(selectedLog.payload, null, 2)}</pre>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition min-h-[40px]"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
