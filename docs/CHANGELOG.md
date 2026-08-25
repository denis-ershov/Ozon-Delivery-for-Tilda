# Changelog

Все значимые изменения проекта документируются в этом файле.

## [1.1.0] - 2026-08-25 (Production Ready Senior+)

### Добавлено

- **Связка Dashboard с Gateway API:**
  - Типизированный HTTP-клиент [`DashboardApiClient`](file:///e:/DEV/Project/Ozon%20Delivery%20for%20Tilda/apps/dashboard/src/lib/api.ts) с автоматическим управлением JWT-токенами, авторизацией и методами работы с заказами, сайтами, ключами и вебхуками.
  - Интеграция реального API на страницах Обзора, Заказов (поиск, фильтры, карточка с таймлайном, ручной sync), Сайтов (валидация ключей Ozon в реальном времени), Настроек и Журнала Вебхуков.
- **Backend Hardening и Валидация:**
  - Строгие Zod схемы валидации входных данных (`validation.ts`) для всех публичных роутов (`/v1/delivery/check`, `/v1/delivery/points`, `/v1/delivery/checkout`) и роутов администрирования.
- **Фоновый опрос статусов Ozon (Status Syncer Worker):**
  - Реализован фоновый воркер [`status-syncer.ts`](file:///e:/DEV/Project/Ozon%20Delivery%20for%20Tilda/apps/gateway/src/services/status-syncer.ts), опрашивающий OzonLogistics для незавершенных отправлений и обновляющий статусы в БД.
  - Настроен Graceful Shutdown сервера.
- **Автоматизированное тестирование (Vitest):**
  - Unit-тесты для конечного автомата `DeliveryStateMachine` (FSM, инвалидация checkout, fallback).
  - Unit-тесты для `TypedEventBus`.
  - Unit-тесты для `MemoryCache` (LRU вытеснение, TTL).
  - Unit-тесты для `CryptoService` (AES-256-GCM шифрование, расшифровка, проверка тегов аутентификации).
- **Инфраструктура и CI/CD:**
  - Настроен GitHub Actions workflow (`.github/workflows/ci.yml`) с автоматической проверкой типов, тестами и сборкой Docker-образов.
  - Добавлены команды `pnpm test` и `pnpm test:watch`.

## [1.0.0] - 2026-08-25

### Добавлено

- **Ядро (`packages/core`):**
  - Детерминированная State Machine жизненного цикла доставки (`state-machine.ts`).
  - Строго типизированный Event Bus (`event-bus.ts`).
  - Модуль кеширования In-Memory и LocalStorage с TTL (`cache/`).
  - Структурированный логгер (`logger.ts`) и сборщик телеметрии воронки (`telemetry.ts`).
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
  - Multi-stage `Dockerfile`.
- **Личный Кабинет Продавца (`apps/dashboard`):**
  - Приложение на Next.js 14+ App Router и Tailwind CSS.
  - Реестр заказов с таймлайном статусов Ozon, аудит вебхуков, аналитика воронки.
