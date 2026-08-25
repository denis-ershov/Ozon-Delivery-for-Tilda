'use client';

import React, { useState } from 'react';

interface OrderItem {
  id: string;
  tildaTranId: string;
  ozonPostingNumber?: string;
  status: string;
  customerName: string;
  customerPhone: string;
  pvzAddress: string;
  deliveryPrice: number;
  cartTotal: number;
  createdAt: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  trackingHistory?: Array<{ status: string; description: string; timestamp: string }>;
}

const MOCK_ORDERS: OrderItem[] = [
  {
    id: 'ord_1',
    tildaTranId: '467251:8442970',
    ozonPostingNumber: '92837482-0001',
    status: 'IN_TRANSIT',
    customerName: 'Иван Иванов',
    customerPhone: '+7 (999) 123-45-67',
    pvzAddress: 'г. Москва, ул. Арбат, д. 10',
    deliveryPrice: 350,
    cartTotal: 4500,
    createdAt: '2026-08-25 10:30',
    items: [
      { name: 'Футболка оверсайз черная (L)', quantity: 2, price: 2000 },
      { name: 'Носки спортивные белые', quantity: 1, price: 500 },
    ],
    trackingHistory: [
      { status: 'NEW', description: 'Заказ получен из Tilda', timestamp: '2026-08-25 10:30' },
      { status: 'CREATED', description: 'Зарегистрирован в OzonLogistics', timestamp: '2026-08-25 10:31' },
      { status: 'IN_TRANSIT', description: 'Отправление в пути на сортировочный центр', timestamp: '2026-08-25 11:15' },
    ],
  },
  {
    id: 'ord_2',
    tildaTranId: '467251:8442971',
    ozonPostingNumber: '92837482-0002',
    status: 'ARRIVED_AT_PICKUP',
    customerName: 'Елена Смирнова',
    customerPhone: '+7 (916) 777-88-99',
    pvzAddress: 'г. Санкт-Петербург, Невский пр., д. 45',
    deliveryPrice: 420,
    cartTotal: 8900,
    createdAt: '2026-08-24 15:40',
    items: [{ name: 'Зимняя куртка пуховая (M)', quantity: 1, price: 8900 }],
    trackingHistory: [
      { status: 'NEW', description: 'Заказ получен из Tilda', timestamp: '2026-08-24 15:40' },
      { status: 'CREATED', description: 'Зарегистрирован в OzonLogistics', timestamp: '2026-08-24 15:41' },
      { status: 'IN_TRANSIT', description: 'В пути в город назначения', timestamp: '2026-08-24 18:00' },
      { status: 'ARRIVED_AT_PICKUP', description: 'Готов к выдаче в ПВЗ. Срок хранения до 01.09', timestamp: '2026-08-25 09:20' },
    ],
  },
  {
    id: 'ord_3',
    tildaTranId: '467251:8442972',
    ozonPostingNumber: '92837482-0003',
    status: 'DELIVERED',
    customerName: 'Алексей Петров',
    customerPhone: '+7 (903) 555-44-33',
    pvzAddress: 'г. Казань, ул. Баумана, д. 22',
    deliveryPrice: 350,
    cartTotal: 2100,
    createdAt: '2026-08-22 12:10',
    items: [{ name: 'Книга «Senior Engineer Guide»', quantity: 1, price: 2100 }],
    trackingHistory: [
      { status: 'DELIVERED', description: 'Заказ выдан покупателю в ПВЗ', timestamp: '2026-08-24 17:30' },
    ],
  },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>(MOCK_ORDERS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.tildaTranId.includes(searchTerm) ||
      (o.ozonPostingNumber && o.ozonPostingNumber.includes(searchTerm)) ||
      o.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.customerPhone.includes(searchTerm);

    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleSyncStatus = async (orderId: string) => {
    setIsSyncing(true);
    // Имитация синхронизации с Ozon API
    setTimeout(() => {
      setIsSyncing(false);
      alert('Статус отправления успешно обновлен из Ozon Seller API');
    }, 1000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'IN_TRANSIT':
        return <span className="badge-status status-transit">🚚 В пути</span>;
      case 'ARRIVED_AT_PICKUP':
        return <span className="badge-status status-created">📦 В пункте выдачи</span>;
      case 'DELIVERED':
        return <span className="badge-status status-delivered">🟢 Выдан</span>;
      case 'ERROR':
        return <span className="badge-status status-error">⚠️ Ошибка Ozon</span>;
      default:
        return <span className="badge-status status-new">🟡 Новый</span>;
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Заказы и трекинг Ozon</h1>
          <p className="text-sm text-slate-500 mt-1">
            Отслеживание статусов отправлений, состава посылок и пунктов выдачи
          </p>
        </div>
      </div>

      {/* Фильтры и поиск */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between dash-card p-4">
        <input
          type="text"
          placeholder="Поиск по номеру Tilda, Ozon, имени или телефону..."
          className="w-full sm:w-96 px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-slate-50"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="flex gap-2 w-full sm:w-auto overflow-x-auto">
          {['ALL', 'IN_TRANSIT', 'ARRIVED_AT_PICKUP', 'DELIVERED', 'ERROR'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                statusFilter === st
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL'
                ? 'Все'
                : st === 'IN_TRANSIT'
                ? 'В пути'
                : st === 'ARRIVED_AT_PICKUP'
                ? 'В ПВЗ'
                : st === 'DELIVERED'
                ? 'Выдано'
                : 'Ошибки'}
            </button>
          ))}
        </div>
      </div>

      {/* Таблица заказов */}
      <div className="dash-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="p-4">Заказ Tilda / Ozon</th>
                <th className="p-4">Покупатель</th>
                <th className="p-4">Пункт выдачи</th>
                <th className="p-4">Сумма корзины</th>
                <th className="p-4">Доставка</th>
                <th className="p-4">Статус Ozon</th>
                <th className="p-4 text-right">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50 transition">
                  <td className="p-4">
                    <p className="font-semibold text-slate-900">{ord.tildaTranId}</p>
                    <p className="text-xs text-blue-600 font-mono mt-0.5">
                      {ord.ozonPostingNumber || '—'}
                    </p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-slate-800">{ord.customerName}</p>
                    <p className="text-xs text-slate-500">{ord.customerPhone}</p>
                  </td>
                  <td className="p-4 max-w-xs truncate" title={ord.pvzAddress}>
                    {ord.pvzAddress}
                  </td>
                  <td className="p-4 font-semibold text-slate-900">{ord.cartTotal} ₽</td>
                  <td className="p-4 text-slate-700">{ord.deliveryPrice} ₽</td>
                  <td className="p-4">{getStatusBadge(ord.status)}</td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setSelectedOrder(ord)}
                      className="px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-semibold rounded-lg transition"
                    >
                      Детали &rarr;
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Модальное окно детализации заказа */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Заказ #{selectedOrder.tildaTranId}
                </h2>
                <p className="text-xs text-slate-500 font-mono">
                  Отправление Ozon: {selectedOrder.ozonPostingNumber}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-slate-400 hover:text-slate-600 text-2xl"
              >
                &times;
              </button>
            </div>

            {/* Карточка покупателя и ПВЗ */}
            <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Покупатель</p>
                <p className="font-semibold text-slate-900 mt-1">{selectedOrder.customerName}</p>
                <p className="text-xs text-slate-600">{selectedOrder.customerPhone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Пункт выдачи Ozon</p>
                <p className="font-semibold text-slate-900 mt-1">{selectedOrder.pvzAddress}</p>
                <p className="text-xs text-slate-600">Доставка: {selectedOrder.deliveryPrice} ₽</p>
              </div>
            </div>

            {/* Состав заказа */}
            <div>
              <p className="text-xs text-slate-500 uppercase font-semibold mb-2">Состав товаров</p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-sm">
                {selectedOrder.items.map((it, idx) => (
                  <div key={idx} className="p-3 flex justify-between items-center bg-white">
                    <span className="font-medium text-slate-800">{it.name}</span>
                    <span className="text-slate-500">
                      {it.quantity} шт. &times; {it.price} ₽
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Таймлайн статусов */}
            <div>
              <p className="text-xs text-slate-500 uppercase font-semibold mb-2">История статусов Ozon</p>
              <div className="space-y-3 border-l-2 border-blue-500 pl-4 ml-2">
                {selectedOrder.trackingHistory?.map((h, idx) => (
                  <div key={idx} className="text-xs">
                    <p className="font-semibold text-slate-800">{h.description}</p>
                    <p className="text-[11px] text-slate-500">{h.timestamp}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Кнопки действий */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                disabled={isSyncing}
                onClick={() => handleSyncStatus(selectedOrder.id)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition"
              >
                {isSyncing ? 'Синхронизация...' : '🔄 Синхронизировать с Ozon'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
