'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';

interface OrderItem {
  id: string;
  tildaTranId: string;
  ozonPostingNumber?: string;
  ozonOrderId?: string;
  status: string;
  customerName: string;
  customerPhone: string;
  pvzAddress: string;
  deliveryPrice: number;
  cartTotal: number;
  createdAt: string;
  errorMessage?: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  trackingHistory?: Array<{ status: string; description: string; timestamp: string }>;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReasons, setCancelReasons] = useState<Array<{ id: number; title: string }>>([]);
  const [selectedReasonId, setSelectedReasonId] = useState<number>(352);
  const [cancelComment, setCancelComment] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const [res, reasons] = await Promise.allSettled([
        api.getOrders({ status: statusFilter, search: searchTerm }),
        api.getCancelReasons(),
      ]);

      if (res.status === 'fulfilled') {
        setOrders(res.value.items || []);
      }
      if (reasons.status === 'fulfilled' && reasons.value) {
        setCancelReasons(reasons.value);
      }
    } catch (err) {
      console.warn('Ошибка загрузки данных заказов:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadOrders();
  };

  const handleSyncStatus = async (orderId: string) => {
    setIsSyncing(true);
    try {
      const res = await api.syncOrderStatus(orderId);
      if (res.order) {
        setSelectedOrder(res.order);
        setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      }
      alert('Статус отправления успешно обновлен из службы Озон Доставки');
    } catch (err: any) {
      alert(`Ошибка обновления статуса: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!selectedOrder) return;
    setIsCancelling(true);
    try {
      const res = await api.cancelOrder(selectedOrder.id, selectedReasonId, cancelComment);
      if (res.order) {
        setSelectedOrder(res.order);
        setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? res.order : o)));
      }
      setShowCancelModal(false);
      alert('Заказ успешно отменен в логистической системе Озон');
    } catch (err: any) {
      alert(`Ошибка отмены: ${err.message}`);
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'IN_TRANSIT':
        return (
          <span className="badge-status status-transit inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
            В пути
          </span>
        );
      case 'ARRIVED_AT_PICKUP':
        return (
          <span className="badge-status status-created inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            В ПВЗ
          </span>
        );
      case 'DELIVERED':
        return (
          <span className="badge-status status-delivered inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
            Выдан
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="badge-status status-error inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
            Отменен
          </span>
        );
      case 'ERROR':
        return (
          <span className="badge-status status-error inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
            Ошибка
          </span>
        );
      case 'CREATED_IN_OZON':
        return (
          <span className="badge-status status-created inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            Зарегистрирован
          </span>
        );
      case 'NEW':
      default:
        return (
          <span className="badge-status status-pending inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Ожидает
          </span>
        );
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 p-3 sm:p-5 lg:p-6 space-y-3.5 sm:space-y-5 overflow-x-hidden">
      {/* 1. Хедер страницы */}
      <div className="w-full bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="text-base sm:text-xl font-black text-slate-900 tracking-tight truncate">
            Заказы и доставка Ozon
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
            Синхронизация отправлений с личным кабинетом Ozon и заявками Tilda
          </p>
        </div>

        <button
          onClick={loadOrders}
          aria-label="Обновить список заказов"
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition min-h-[34px] self-start sm:self-auto shrink-0"
        >
          <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>Обновить</span>
        </button>
      </div>

      {/* 2. Поиск и быстрые фильтры (Идеальная защита от overflow) */}
      <div className="w-full bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-2.5 min-w-0">
        <form onSubmit={handleSearchSubmit} className="w-full relative min-w-0">
          <input
            type="text"
            placeholder="Поиск по номеру заказа, трекингу или телефону..."
            className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white transition font-medium min-h-[38px]"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <svg className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </form>

        {/* Прокручиваемая строка фильтров статусов без нативных скроллбаров */}
        <div className="w-full overflow-x-auto no-scrollbar py-0.5">
          <div className="inline-flex sm:flex sm:flex-wrap items-center gap-1.5 min-w-max sm:min-w-0">
            {[
              { id: 'ALL', label: 'Все' },
              { id: 'NEW', label: 'Ожидают' },
              { id: 'IN_TRANSIT', label: 'В пути' },
              { id: 'ARRIVED_AT_PICKUP', label: 'В ПВЗ' },
              { id: 'DELIVERED', label: 'Выданы' },
              { id: 'CANCELLED', label: 'Отменены' },
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition whitespace-nowrap min-h-[32px] ${
                  statusFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Мобильный карточный вид (< md / смартфоны и планшеты) */}
      <div className="md:hidden space-y-2.5 w-full min-w-0">
        {loading ? (
          <div className="p-6 text-center bg-white rounded-2xl border border-slate-200">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-slate-500 font-medium">Загрузка заказов...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-6 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-1">
            <p className="text-xs font-bold text-slate-700">Заказы не найдены</p>
            <p className="text-[11px] text-slate-400">Оформите тестовый заказ в песочнице</p>
          </div>
        ) : (
          orders.map((ord) => (
            <div
              key={ord.id}
              onClick={() => setSelectedOrder(ord)}
              className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-2.5 active:scale-[0.99] transition cursor-pointer min-w-0"
            >
              {/* Верх: Номер и статус */}
              <div className="flex items-start justify-between gap-1.5 min-w-0">
                <div className="min-w-0">
                  <span className="font-black text-slate-900 text-xs sm:text-sm">№ {ord.tildaTranId}</span>
                  <p className="text-[10px] text-blue-600 font-mono font-medium truncate">
                    {ord.ozonPostingNumber ? `Ozon: ${ord.ozonPostingNumber}` : 'Регистрируется в Ozon'}
                  </p>
                </div>
                {getStatusBadge(ord.status)}
              </div>

              {/* Тело карточки */}
              <div className="text-[11px] text-slate-600 space-y-1 pt-1.5 border-t border-slate-100 font-medium min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Получатель:</span>
                  <span className="font-bold text-slate-800 truncate">{ord.customerName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Телефон:</span>
                  <a
                    href={`tel:${ord.customerPhone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-blue-600 underline"
                  >
                    {ord.customerPhone}
                  </a>
                </div>
                <div className="flex items-start justify-between gap-1">
                  <span className="text-slate-400 shrink-0">ПВЗ:</span>
                  <span className="text-slate-700 text-right truncate">{ord.pvzAddress}</span>
                </div>
                <div className="flex items-center justify-between pt-0.5 text-slate-900">
                  <span className="text-slate-400">Сумма заказа:</span>
                  <span className="font-black">{ord.cartTotal.toLocaleString('ru-RU')} ₽</span>
                </div>
              </div>

              {/* Кнопка подробностей */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedOrder(ord);
                }}
                className="w-full py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold rounded-xl transition min-h-[36px] flex items-center justify-center gap-1"
              >
                <span>Подробности и трекинг</span>
                <span>&rarr;</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* 4. Таблица для MacBook Air 13", Pro и десктопов (>= md) */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="p-3">Заказ Tilda / Ozon</th>
                <th className="p-3">Получатель</th>
                <th className="p-3">Пункт выдачи</th>
                <th className="p-3">Сумма + Доставка</th>
                <th className="p-3">Статус</th>
                <th className="p-3 text-right">Управление</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <p className="font-medium">Загрузка заказов...</p>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <p className="text-xs font-semibold text-slate-600">Заказы не найдены</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Оформите тестовый заказ в песочнице</p>
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3">
                      <p className="font-extrabold text-slate-900">№ {ord.tildaTranId}</p>
                      <p className="text-[10px] text-blue-600 font-mono font-semibold mt-0.5 truncate max-w-[140px]">
                        {ord.ozonPostingNumber ? `Ozon: ${ord.ozonPostingNumber}` : 'Создается'}
                      </p>
                    </td>
                    <td className="p-3">
                      <p className="font-bold text-slate-800">{ord.customerName}</p>
                      <p className="text-[10px] text-slate-500">{ord.customerPhone}</p>
                    </td>
                    <td className="p-3 max-w-[180px] lg:max-w-[240px] truncate" title={ord.pvzAddress}>
                      {ord.pvzAddress}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <p className="font-bold text-slate-900">{ord.cartTotal.toLocaleString('ru-RU')} ₽</p>
                      <p className="text-[10px] text-blue-600 font-semibold">Доставка: {ord.deliveryPrice} ₽</p>
                    </td>
                    <td className="p-3">{getStatusBadge(ord.status)}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-lg transition whitespace-nowrap text-xs"
                      >
                        Детали &rarr;
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Модальное окно детализации заказа */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl max-w-xl w-full p-4 sm:p-5 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto border border-slate-100">
            {/* Хедер */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-900">
                  Заказ № {selectedOrder.tildaTranId}
                </h2>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                  Ozon: {selectedOrder.ozonPostingNumber || 'Не присвоен'}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                aria-label="Закрыть"
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-sm transition"
              >
                &times;
              </button>
            </div>

            {/* Карточка покупателя и ПВЗ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200/80">
              <div className="space-y-0.5">
                <p className="text-[9px] font-bold text-slate-400 uppercase">Покупатель</p>
                <p className="font-bold text-slate-900">{selectedOrder.customerName}</p>
                <p className="text-slate-600">{selectedOrder.customerPhone}</p>
              </div>
              <div className="space-y-0.5">
                <p className="text-[9px] font-bold text-slate-400 uppercase">Пункт выдачи Ozon</p>
                <p className="font-semibold text-slate-900 leading-snug">{selectedOrder.pvzAddress}</p>
              </div>
            </div>

            {/* Состав отправления */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Содержимое ({selectedOrder.items?.length || 0})
              </p>
              <div className="border border-slate-100 rounded-xl divide-y divide-slate-100 overflow-hidden">
                {selectedOrder.items && selectedOrder.items.length > 0 ? (
                  selectedOrder.items.map((it, idx) => (
                    <div key={idx} className="p-2 bg-white flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-800 font-bold truncate">{it.name}</span>
                      <span className="text-slate-500 shrink-0 ml-2">
                        {it.quantity} шт. &times; {it.price.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="p-2 text-xs text-slate-400">Данные о товарах переданы из корзины ST100</p>
                )}
              </div>
            </div>

            {/* Кнопки действий */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
              <button
                onClick={() => handleSyncStatus(selectedOrder.id)}
                disabled={isSyncing}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-50 min-h-[38px]"
              >
                {isSyncing ? 'Обновление...' : '🔄 Синхронизировать статус'}
              </button>

              {selectedOrder.status !== 'CANCELLED' && selectedOrder.status !== 'DELIVERED' && (
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl border border-rose-200 transition min-h-[38px]"
                >
                  Отменить в Ozon
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно отмены */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl max-w-md w-full p-4 space-y-3 shadow-2xl border border-slate-100">
            <h3 className="text-sm font-black text-slate-900">
              Отмена отправления в Ozon
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              Выберите причину отмены заказа в Ozon Seller API:
            </p>

            <div className="space-y-2">
              <select
                value={selectedReasonId}
                onChange={(e) => setSelectedReasonId(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold outline-none bg-slate-50 focus:bg-white"
              >
                {cancelReasons.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>

              <textarea
                placeholder="Комментарий (опционально)..."
                value={cancelComment}
                onChange={(e) => setCancelComment(e.target.value)}
                rows={3}
                className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-medium outline-none bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => setShowCancelModal(false)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition min-h-[36px]"
              >
                Назад
              </button>
              <button
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-50 min-h-[36px]"
              >
                {isCancelling ? 'Отмена...' : 'Подтвердить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
