'use client';

import React, { useState } from 'react';

interface WebhookLog {
  id: string;
  tranId: string;
  ip: string;
  status: 'SUCCESS' | 'ERROR' | 'ALREADY_PROCESSED';
  createdAt: string;
  payload: any;
}

const MOCK_LOGS: WebhookLog[] = [
  {
    id: 'log_1',
    tranId: '467251:8442970',
    ip: '185.165.123.45',
    status: 'SUCCESS',
    createdAt: '2026-08-25 10:30:12',
    payload: {
      tranid: '467251:8442970',
      Name: 'Иван Иванов',
      Phone: '+79991234567',
      ozon_pvz_id: '12345',
      ozon_delivery_price: '350',
      ozon_delivery_address: 'Москва, Арбат 10',
    },
  },
  {
    id: 'log_2',
    tranId: '467251:8442971',
    ip: '185.165.123.45',
    status: 'SUCCESS',
    createdAt: '2026-08-24 15:40:02',
    payload: {
      tranid: '467251:8442971',
      Name: 'Елена Смирнова',
      Phone: '+79167778899',
      ozon_pvz_id: '54321',
      ozon_delivery_price: '420',
      ozon_delivery_address: 'Санкт-Петербург, Невский 45',
    },
  },
];

export default function WebhooksPage() {
  const [logs] = useState<WebhookLog[]>(MOCK_LOGS);
  const [selectedLog, setSelectedLog] = useState<WebhookLog | null>(null);

  const handleRetry = (logId: string) => {
    alert(`Повторная отправка вебхука ${logId} инициирована`);
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Журнал Webhook от Tilda</h1>
        <p className="text-sm text-slate-500 mt-1">
          История входящих POST-запросов с формами заказов и аудит вызовов Ozon API
        </p>
      </div>

      <div className="dash-card overflow-hidden">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="p-4">Время</th>
              <th className="p-4">ID транзакции Tilda</th>
              <th className="p-4">IP адрес</th>
              <th className="p-4">Статус обработки</th>
              <th className="p-4 text-right">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50 transition">
                <td className="p-4 font-mono text-xs">{log.createdAt}</td>
                <td className="p-4 font-semibold text-slate-900">{log.tranId}</td>
                <td className="p-4 font-mono text-xs text-slate-500">{log.ip}</td>
                <td className="p-4">
                  {log.status === 'SUCCESS' ? (
                    <span className="badge-status status-delivered">Успешно</span>
                  ) : (
                    <span className="badge-status status-error">Ошибка</span>
                  )}
                </td>
                <td className="p-4 text-right space-x-2">
                  <button
                    onClick={() => setSelectedLog(log)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
                  >
                    Payload
                  </button>
                  <button
                    onClick={() => handleRetry(log.id)}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-semibold rounded-lg transition"
                  >
                    Повторить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedLog && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Payload вебхука #{selectedLog.tranId}</h2>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-slate-600 text-xl"
              >
                &times;
              </button>
            </div>
            <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs overflow-x-auto max-h-96">
              {JSON.stringify(selectedLog.payload, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
