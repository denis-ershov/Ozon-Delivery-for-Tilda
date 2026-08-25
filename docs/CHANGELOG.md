# Changelog

Все значимые изменения проекта документируются в этом файле.

## [1.12.0] - 2026-08-25 (Zero Native Scrollbars & Adaptive Wrappers)

### Исправлено по стандартам UI/UX Pro Max

- **Устранение серых нативных полос прокрутки Windows под табами фильтров и городов:**
  - Добавлены кроссбраузерные глобальные CSS-утилиты `.no-scrollbar` и `.scrollbar-none` в [`apps/dashboard/src/app/globals.css`](file:///e:/DEV/Project/Ozon%20Delivery%20for%20Tilda/apps/dashboard/src/app/globals.css) с правилами `-webkit-scrollbar { display: none; }`, `scrollbar-width: none` (Firefox) и `-ms-overflow-style: none` (Edge).
  - На странице **«Заказы и доставка» (`/orders`)**: таб-бар статусов переведен на чистый touch-скролл на смартфонах и адаптивный перенос `sm:flex-wrap` на экранах планшетов и ПК.
  - На странице **«Демо-песочница» (`/preview`)**: переключатель городов переведен на `no-scrollbar py-0.5` с авто-переносом `sm:flex-wrap`, полностью исключив появление полос прокрутки.

## [1.11.0] - 2026-08-25 (Yandex Maps Graceful Fallback & Fast-Refresh Resilience)

### Исправлено

- **Устранение критической ошибки `window.ymaps.Map is not a constructor` и `Invalid API key`:**
  - Удален жестко зашитый невалидный ключ из параметров скрипта.
  - Добавлена дедупликация тега `<script id="yandex-maps-sdk-script">`.
  - Добавлена полная изоляция вызовов `new window.ymaps.Map` в `try / catch` с проверкой `typeof window.ymaps?.Map === 'function'`.
  - Реализован интерактивный векторный **Fallback-симулятор карты**.
