'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isRegister) {
        await api.register(email, password, companyName);
      } else {
        await api.login(email, password);
      }
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Ошибка входа в систему');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await api.demoLogin();
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Ошибка запуска демо-режима');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-slate-200/80 shadow-xl space-y-6">
        {/* Логотип и заголовок */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 mx-auto flex items-center justify-center text-white font-black text-2xl shadow-md shadow-blue-500/20">
            О
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Озон Доставка для Тильды
          </h1>
          <p className="text-xs text-slate-500">
            {isRegister
              ? 'Регистрация личного кабинета продавца'
              : 'Вход в личный кабинет управления доставкой'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 text-rose-800 text-xs rounded-xl border border-rose-200 font-medium">
            ⚠️ {error}
          </div>
        )}

        {/* Форма */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Название магазина
              </label>
              <input
                type="text"
                required
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white"
                placeholder="Мой магазин на Tilda"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Электронная почта
            </label>
            <input
              type="email"
              required
              className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white"
              placeholder="seller@store.ru"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Пароль
            </label>
            <input
              type="password"
              required
              className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-slate-50 focus:bg-white"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition shadow-sm disabled:opacity-50"
          >
            {loading ? 'Проверка данных...' : isRegister ? 'Зарегистрироваться' : 'Войти в кабинет'}
          </button>
        </form>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 w-full"></div>
          <span className="bg-white px-3 text-xs text-slate-400 font-medium absolute">или</span>
        </div>

        {/* Кнопка быстрого входа в демо */}
        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading}
          className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
        >
          <span>🚀</span>
          <span>Войти в демо-кабинет в 1 клик</span>
        </button>

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError(null);
            }}
            className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
          >
            {isRegister
              ? 'Уже есть аккаунт? Войти'
              : 'Нет учетной записи? Зарегистрировать магазин'}
          </button>
        </div>
      </div>
    </div>
  );
}
