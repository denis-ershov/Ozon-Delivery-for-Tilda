# Changelog

Все значимые изменения проекта документируются в этом файле.

## [1.0.0] - 2026-08-25

### Добавлено

- **Ядро (`packages/core`):**
  - Детерминированная State Machine жизненного цикла доставки с контекстом, переходами и инвалидацией checkout (`state-machine.ts`).
  - Строго типизированный Event Bus (`event-bus.ts`).
  - Модуль кеширования In-Memory (LRU) и LocalStorage с TTL (`cache/`).
  - Структурированный логгер (`logger.ts`) и сборщик телеметрии воронки (`telemetry.ts`).
  - Модуль конфигурации `WidgetConfig` (`config.ts`).
- **SDK и провайдер Ozon (`packages/sdk`, `packages/providers/ozon`):**
  - Доменные DTO и интерфейс `DeliveryProvider`.
  - HTTP-клиент `GatewayClient` для взаимодействия виджета с бэкендом.
  - Адаптер `OzonProviderV1` с поддержкой методов OzonLogistics, retry при 429/5xx с exponential backoff и jitter.
- **Адаптер Tilda и UI Kit (`packages/adapters/tilda`, `packages/ui`, `packages/widget`):**
  - Наблюдатель за корзиной ST100 (`tcart-observer.ts`) через MutationObserver.
  - Менеджер скрытых полей (`hidden-fields.ts`) и перехватчик валидации формы (`form-validator.ts`).
  - Изолированный UI Kit с адаптивным модальным окном выбора ПВЗ, Bottom Sheet для мобильных, интеграцией Яндекс.Карт и кнопкой-триггером в корзине.
  - IIFE-бандл виджета (`packages/widget`).
- **Бэкенд Gateway (`apps/gateway`):**
  - Fastify сервер с CORS, JWT и обработкой ошибок.
  - PostgreSQL схема через Drizzle ORM (`accounts`, `sites`, `site_credentials`, `site_settings`, `orders`, `webhook_logs`).
  - Сервис шифрования API-ключей AES-256-GCM (`crypto.ts`).
  - Redis кеширование списков ПВЗ (`cache.ts`).
  - Процессор заказов и Webhook Tilda с защитой от дублирования по `tranid` (`order-processor.ts`).
  - Public API роуты (`/v1/config`, `/v1/delivery/check`, `/v1/delivery/points`, `/v1/delivery/checkout`).
  - Admin API роуты для ЛК продавца (аутентификация, сайты, настройки, заказы, вебхуки, аналитика).
  - Multi-stage `Dockerfile`.
- **Личный Кабинет Продавца (`apps/dashboard`):**
  - Приложение на Next.js 14+ App Router и Tailwind CSS.
  - Раздел «Сводка и метрики» (KPI, статус здоровья сервисов).
  - Раздел «Заказы и трекинг» (таблица, поиск, фильтрация, карточка заказа с историей статусов, ручная синхронизация с Ozon).
  - Раздел «Магазины и ключи» (управление сайтами, валидация ключей Ozon при вводе).
  - Раздел «Настройки виджета» (темы, fallback, бесплатная доставка, наценка).
  - Раздел «Журнал Webhook» (аудит сырых логов, повторная отправка).
  - Раздел «Аналитика воронки» (воронка конверсий и топ городов).

### Обоснование

Комплексная реализация SDK-first архитектуры, изолированного клиентского виджета, отказоустойчивого Gateway-сервиса и Личного Кабинета Продавца для полноценного запуска в Production (Senior+ уровень).
