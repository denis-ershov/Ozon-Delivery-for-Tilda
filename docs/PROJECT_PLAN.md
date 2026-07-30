# Ozon Delivery for Tilda — SDK-first архитектура

## Смена парадигмы

Проект строится не вокруг «виджета для Tilda», а вокруг **Delivery SDK** с адаптерами.

```mermaid
flowchart TB
    subgraph client [Браузер Tilda]
        Widget[packages/widget]
        UI[packages/ui]
        TildaAdapter[packages/adapters/tilda]
    end

    subgraph sdkLayer [SDK слой]
        Core[packages/core]
        SDK[packages/sdk]
        OzonProvider[packages/providers/ozon]
    end

    subgraph server [Сервер]
        Gateway[apps/gateway]
        Dashboard[apps/dashboard]
        DB[(PostgreSQL)]
        Redis[(Redis cache)]
    end

    subgraph external [Внешние API]
        TildaWH[Tilda Webhook]
        OzonAPI[Ozon Seller API OzonLogistics]
        YandexMaps[Яндекс Карты / др.]
    end

    Widget --> UI
    Widget --> TildaAdapter
    Widget --> SDK
    SDK --> Core
    SDK --> OzonProvider
    OzonProvider -->|HTTPS| Gateway
    TildaAdapter -->|tcart events| Widget
    TildaWH -->|POST заказ| Gateway
    Gateway --> OzonAPI
    Gateway --> Redis
    Gateway --> DB
    Dashboard --> Gateway
    UI -->|map key из config| YandexMaps
```

### Четыре независимых слоя

| Слой | Пакет | Ответственность |
|---|---|---|
| **Core** | `packages/core` | State machine, event bus, cache, config, logger, telemetry |
| **SDK** | `packages/sdk` + `packages/providers/*` | `DeliveryProvider` интерфейс, адаптеры API (Ozon v1, позже CDEK) |
| **Platform Adapter** | `packages/adapters/tilda` | ST100, скрытые поля, `tcart`, webhook payload |
| **UI Kit** | `packages/ui` | Карта, список ПВЗ, bottom sheet, UX-состояния, a11y |

**Widget** (`packages/widget`) — тонкая сборка: Core + SDK + Tilda Adapter + UI.

**Gateway** (`apps/gateway`) — мини-сервис-посредник: хранит секреты, проксирует Ozon API, принимает webhook Tilda, отдаёт конфиг виджету.

**Dashboard** (`apps/dashboard`) — полный ЛК: ключи Ozon/карт, настройки виджета, мульти-магазин, аналитика, логи, история webhook.

---

## Gateway — роль и контракт

Gateway решает проблему секретов (`Client-Id` + `Api-Key` Ozon, ключи Яндекс.Карт) и централизует логику.

### REST API для виджета (публичный, по `site_token`)

| Endpoint | Назначение |
|---|---|
| `GET /v1/config` | Конфиг виджета (тема, язык, карта, fallback) |
| `POST /v1/delivery/check` | Прокси → Ozon `/v1/delivery/check` |
| `POST /v1/delivery/points` | Прокси → `/v1/delivery/point/list` (+ кеш) |
| `POST /v1/delivery/checkout` | Прокси → `/v2/delivery/checkout` |
| `POST /v1/delivery/calculate` | Прокси → `/v1/delivery` |

### Webhook от Tilda (приватный URL per site)

| Endpoint | Назначение |
|---|---|
| `POST /webhook/tilda/:siteId` | Приём заказа → валидация → `order/create` в Ozon → сохранение в БД |

### Admin API для Dashboard (JWT)

| Группа | Назначение |
|---|---|
| `/admin/sites` | Мульти-магазин: CRUD сайтов Tilda |
| `/admin/credentials` | Ключи Ozon, Яндекс.Карт (encrypted at rest) |
| `/admin/settings` | Поведение виджета, fallback, тема |
| `/admin/orders` | История заказов, статусы |
| `/admin/webhooks` | Лог входящих webhook + ответы |
| `/admin/analytics` | Воронка, ошибки, telemetry aggregates |
| `/admin/logs` | Debug-логи gateway (фильтр по siteId) |

Стек gateway: **Node.js + TypeScript**, Fastify (или Hono), PostgreSQL, Redis.

---

## State Machine — жизненный цикл доставки

Документ: [docs/STATE_MACHINE.md](docs/STATE_MACHINE.md)

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> NeedRecalculate: cart:changed
    Idle --> NeedRecalculate: phone:changed
    NeedRecalculate --> Calculating: startCheckout
    Calculating --> Ready: checkout:success
    Calculating --> Error: checkout:failed
    Calculating --> Offline: api:unavailable
    Ready --> PvzSelecting: openPicker
    Ready --> NeedRecalculate: cart:changed
    PvzSelecting --> PvzSelected: pvz:selected
    PvzSelected --> NeedRecalculate: cart:changed
    PvzSelected --> NeedRecalculate: pvz:changed
    PvzSelected --> OrderReady: validate
    OrderReady --> NeedRecalculate: cart:changed
    OrderReady --> Submitting: form:submit
    Submitting --> [*]: order:created
    Error --> NeedRecalculate: retry
    Offline --> Ready: fallback:fixedPrice
    Offline --> Calculating: api:restored
```

### Правила инвалидации checkout

| Событие | Действие виджета |
|---|---|
| Изменение товара / qty | `checkout` → invalid → `NeedRecalculate` |
| Смена ПВЗ | Пересчёт только если checkout expired |
| Смена телефона | Новый `/v1/delivery/check` + пересчёт checkout |
| Checkout TTL истёк | Автоматический `NeedRecalculate` |
| ПВЗ закрылся (API error) | `Error` → предложить другой ПВЗ |

---

## Event Bus

Документ: [docs/EVENTS.md](docs/EVENTS.md)

Core публикует события через `EventEmitter`. Плагины подписываются без изменения ядра.

```ts
// Примеры событий
'delivery:init'
'delivery:cityChanged'
'delivery:cartChanged'
'delivery:checkoutStarted'
'delivery:checkoutCalculated'
'delivery:checkoutInvalidated'
'delivery:pvzOpened'
'delivery:pvzSelected'
'delivery:priceChanged'
'delivery:stateChanged'   // { from, to }
'delivery:error'           // { code, message, retryable }
'delivery:offline'
'delivery:telemetry'       // анонимные метрики
```

Подписчики по умолчанию: `TildaAdapter` (цена в корзине), `UILayer` (рендер), `TelemetryCollector`, `Logger`.

---

## Provider Abstraction + API Versioning

Документ: [docs/OZON_API_ARCHITECTURE.md](docs/OZON_API_ARCHITECTURE.md)

```ts
// packages/sdk/src/provider.ts
interface DeliveryProvider {
  check(params: CheckParams): Promise<CheckResult>;
  getPoints(params: PointsParams): Promise<Point[]>;
  checkout(params: CheckoutParams): Promise<CheckoutResult>;
  calculate(params: CalculateParams): Promise<CalculateResult>;
  createOrder(params: CreateOrderParams): Promise<OrderResult>;
}

// packages/providers/ozon/src/v1/ozon-provider.ts
class OzonProviderV1 implements DeliveryProvider { ... }

// packages/providers/ozon/src/adapter.ts — фасад, переключает версии
class OzonAdapter implements DeliveryProvider {
  constructor(private v1: OzonProviderV1) {}
}
```

Виджет и Core работают только с `DeliveryProvider`. Смена API Ozon → меняется только `packages/providers/ozon`.

---

## Error Architecture

Документ: [docs/ERROR_HANDLING.md](docs/ERROR_HANDLING.md)

| Код / ситуация | Тип | Поведение UI | Retry |
|---|---|---|---|
| HTTP 429 | `RATE_LIMITED` | «Слишком много запросов, подождите» | Exponential backoff, max 3 |
| HTTP 500/502/503 | `PROVIDER_ERROR` | «Сервис временно недоступен» | 2 retry → offline mode |
| Город не найден | `CITY_NOT_FOUND` | Предложить выбрать из списка | Нет |
| ПВЗ закрылся | `PVZ_UNAVAILABLE` | Вернуть в picker, подсветить | Выбор другого |
| Checkout expired | `CHECKOUT_EXPIRED` | Авто-пересчёт | Автоматически |
| Сеть offline | `NETWORK_ERROR` | Offline fallback | При восстановлении сети |
| Валидация телефона | `INVALID_PHONE` | Inline-ошибка в форме | Нет |

Каждая ошибка: `{ code, message, retryable, userMessage, context }`.

Gateway логирует все ошибки Ozon с `requestId` для поддержки.

---

## Offline / Fallback режим

Документ: секция в [docs/ERROR_HANDLING.md](docs/ERROR_HANDLING.md)

Настраивается в ЛК per site:

| Режим | Поведение |
|---|---|
| `block` | Нельзя оформить без расчёта доставки |
| `deferred` | «Доставку выберете после подтверждения заказа» + фикс. цена 0 |
| `fixed` | Фиксированная стоимость из настроек ЛК |
| `manual` | Только выбор города, без API |

---

## Кеширование

Документ: [docs/CACHE_ARCHITECTURE.md](docs/CACHE_ARCHITECTURE.md)

| Данные | Где | TTL |
|---|---|---|
| Список городов | Gateway Redis + client memory | 24h |
| ПВЗ по городу | Gateway Redis + LocalStorage | 1h (или из ЛК) |
| Checkout session | Client memory only | = TTL Ozon checkout |
| Конфиг виджета | Client memory | 5 min, ETag от gateway |

Клиент: `packages/core/src/cache/` — in-memory + LocalStorage adapter.
Сервер: Redis с ключами `site:{id}:city:{name}:points`.

---

## UX States

Документ: [docs/UX_STATES.md](docs/UX_STATES.md)

```
idle | loading | loadingPoints | calculating | searching
| pvzList | mapView | selected | error | unavailable | offline
```

Каждое состояние → компонент UI + a11y aria-live сообщение.

---

## Mobile Architecture

Документ: [docs/MOBILE_ARCHITECTURE.md](docs/MOBILE_ARCHITECTURE.md)

- Desktop: modal / side panel с картой
- Mobile (`< 768px`): **Bottom Sheet** с drag-handle, список ПВЗ, sticky CTA «Выбрать»
- Карта: fullscreen overlay на мобильном
- Touch: swipe-to-close, 44px min tap targets

---

## Accessibility

Документ: [docs/A11Y.md](docs/A11Y.md)

- Полная навигация TAB / Shift+TAB
- ESC — закрыть picker / modal
- Enter — выбрать ПВЗ
- `role="listbox"`, `aria-selected`, `aria-live="polite"` для расчёта
- Focus trap в modal/bottom sheet
- Контраст и размеры по WCAG 2.1 AA

---

## Конфигурация

Документ: [docs/CONFIGURATION.md](docs/CONFIGURATION.md)

Источник правды — **Dashboard → Gateway → `GET /v1/config`**.

В T123 только `data-site-token` (публичный идентификатор сайта).

```ts
interface WidgetConfig {
  theme: 'light' | 'dark' | 'auto';
  language: 'ru' | 'en';
  currency: 'RUB';
  defaultCity?: string;
  autoDetectCity: boolean;
  showMap: boolean;
  showCourier: boolean;
  showPickup: boolean;
  mapProvider: 'yandex' | 'none';      // ключ — только на gateway
  fallbackMode: 'block' | 'deferred' | 'fixed' | 'manual';
  fixedDeliveryPrice?: number;
  debug: boolean;
  telemetryEnabled: boolean;
}
```

`data-*` атрибуты — только override для dev/тестирования.

---

## Logging & Telemetry

Документ: [docs/LOGGING_TELEMETRY.md](docs/LOGGING_TELEMETRY.md)

### Client (`debug: true`)

```
[delivery] checkout() → OK 235ms
[delivery] Ozon returned 429, retry 1/3 in 1000ms
```

### Gateway

Structured JSON logs: `{ siteId, requestId, method, duration, status, error }`.

### Telemetry (анонимно, opt-out в ЛК)

| Событие | Метрика |
|---|---|
| `delivery:init` | Открыли виджет |
| `delivery:pvzOpened` | Начали выбор ПВЗ |
| `delivery:pvzSelected` | Выбрали ПВЗ |
| `delivery:checkoutCalculated` | Успешный расчёт |
| `delivery:error` | Ошибки по code |
| `form:abandon` | Бросили на этапе (state при уходе) |

Dashboard: воронка, error rate, avg checkout time.

---

## Структура монорепо

```
Ozon Delivery for Tilda/
├── README.md
├── LICENSE
├── pnpm-workspace.yaml
├── turbo.json                         # опционально
├── package.json
├── .gitignore
│
├── apps/
│   ├── gateway/                       # Мини-сервис-посредник
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── routes/
│   │   │   │   ├── public/            # API для виджета
│   │   │   │   ├── webhook/           # Tilda webhook
│   │   │   │   └── admin/             # API для dashboard
│   │   │   ├── services/
│   │   │   │   ├── ozon-proxy.ts      # Прокси OzonLogistics
│   │   │   │   ├── order-processor.ts # Webhook → order/create
│   │   │   │   └── cache.ts           # Redis
│   │   │   ├── db/                    # Prisma/Drizzle схема
│   │   │   └── middleware/
│   │   └── package.json
│   │
│   └── dashboard/                     # Личный кабинет (полный)
│       ├── src/
│       │   ├── app/                   # Next.js App Router
│       │   ├── pages/                 # Sites, Credentials, Settings
│       │   ├── Analytics/             # Воронка, ошибки
│       │   ├── Orders/                # История заказов
│       │   ├── Webhooks/              # Лог webhook
│       │   └── Logs/                  # Debug-логи gateway
│       └── package.json
│
├── packages/
│   ├── core/                          # State machine, events, cache, config, logger
│   │   └── src/
│   │       ├── state-machine.ts
│   │       ├── event-bus.ts
│   │       ├── cache/
│   │       ├── config.ts
│   │       ├── logger.ts
│   │       └── telemetry.ts
│   │
│   ├── sdk/                           # DeliveryProvider interface
│   │   └── src/
│   │       ├── provider.ts
│   │       ├── types.ts
│   │       └── gateway-client.ts      # HTTP к apps/gateway
│   │
│   ├── providers/
│   │   └── ozon/                      # OzonAdapter v1
│   │       └── src/v1/
│   │
│   ├── adapters/
│   │   └── tilda/                     # ST100, tcart, hidden fields
│   │       └── src/
│   │
│   ├── ui/                            # UI Kit
│   │   └── src/
│   │       ├── PvzPicker/
│   │       ├── MapView/
│   │       ├── BottomSheet/           # Mobile
│   │       ├── SearchInput/
│   │       └── states/                # Loading, Error, Offline
│   │
│   └── widget/                        # Сборка для Tilda T123
│       ├── vite.config.ts             # IIFE bundle
│       └── dist/ozon-delivery.min.js
│
├── docs/
│   ├── CHANGELOG.md
│   ├── DELIVERY_ARCHITECTURE.md       # Общая схема
│   ├── SDK_ARCHITECTURE.md            # Слои Core/SDK/Adapter/UI
│   ├── GATEWAY_ARCHITECTURE.md        # API gateway, webhook, multi-tenant
│   ├── DASHBOARD_ARCHITECTURE.md      # ЛК, мульти-магазин
│   ├── DB_ARCHITECTURE.md             # Схема БД (sites, orders, webhooks, logs)
│   ├── STATE_MACHINE.md
│   ├── EVENTS.md
│   ├── ERROR_HANDLING.md
│   ├── CACHE_ARCHITECTURE.md
│   ├── UX_STATES.md
│   ├── MOBILE_ARCHITECTURE.md
│   ├── A11Y.md
│   ├── CONFIGURATION.md
│   ├── LOGGING_TELEMETRY.md
│   ├── OZON_API_ARCHITECTURE.md       # OzonLogistics + Provider adapter
│   ├── TILDA_INTEGRATION_ARCHITECTURE.md
│   │
│   ├── api-reference/
│   │   ├── ozon/
│   │   │   ├── README.md
│   │   │   ├── ozon-logistics.md
│   │   │   ├── _incoming/
│   │   │   └── endpoints/
│   │   └── tilda/
│   │       ├── README.md
│   │       ├── cart-st100.md
│   │       ├── webhook.md
│   │       ├── javascript-hooks.md
│   │       └── _incoming/
│   │
│   └── setup/
│       ├── 01-gateway-deploy.md
│       ├── 02-dashboard-setup.md
│       ├── 03-tilda-cart-setup.md
│       ├── 04-widget-install.md
│       └── 05-field-mapping.md
│
├── tilda/                             # Сниппеты для вставки
│   ├── t123-embed.html
│   ├── st100-hidden-fields.md
│   └── webhook-payload-example.json
│
└── docker-compose.yml                 # gateway + postgres + redis (dev)
```

---

## Ozon API (справочно)

Официальная документация: [Ozon Seller API → OzonLogistics](https://docs.ozon.ru/api/seller/#tag/OzonLogistics)

| Endpoint | Использование |
|---|---|
| `POST /v1/seller/ozon-logistics/info` | Проверка подключения (gateway, при сохранении ключей в ЛК) |
| `POST /v1/delivery/check` | Доступность по телефону |
| `POST /v1/delivery/point/list` | Список ПВЗ (кеш) |
| `POST /v1/delivery/point/info` | Детали ПВЗ |
| `POST /v1/delivery/map` | Точки на карте |
| `POST /v2/delivery/checkout` | Расчёт (инвалидируется при изменении корзины) |
| `POST /v1/delivery` | Сплиты доставки |
| `POST /v2/order/create` | Создание заказа (webhook flow) |

Auth: `Client-Id` + `Api-Key` → **только в gateway**, encrypted в БД.

---

## Подключение на Tilda (итоговый flow)

```html
<!-- T123: только site_token, всё остальное из ЛК -->
<div id="ozon-delivery-root"></div>
<script
  src="https://cdn.example.com/ozon-delivery.min.js"
  data-site-token="st_abc123"
  data-gateway-url="https://api.example.com"
></script>
```

1. Виджет → `GET /v1/config` → рендер UI
2. Слушает `tcart` (MutationObserver) → `delivery:cartChanged` → state machine
3. Checkout через gateway → выбор ПВЗ → запись в скрытые поля ST100
4. `tcart__updateDelivery()` — обновление цены
5. `myAfterSendedFunction` — валидация перед оплатой
6. Tilda Webhook → `POST /webhook/tilda/:siteId` → gateway → `order/create`

---

## Этапы реализации

### Фаза 0 — Структура и документация (~20–30 ч)
- Монорепо scaffold (pnpm, tsconfig, docker-compose)
- Все архитектурные документы (state machine, events, errors, cache, UX, a11y, mobile)
- API reference skeleton (ozon + tilda)

### Фаза 1 — Core + SDK + Gateway (~90–130 ч)
- `packages/core`: state machine, event bus, cache, logger
- `packages/sdk` + `packages/providers/ozon`
- `apps/gateway`: Ozon proxy, webhook, PostgreSQL, Redis
- Без dashboard — конфиг через env/seed

### Фаза 2 — UI + Widget + Tilda Adapter (~80–120 ч)
- `packages/ui` (desktop + mobile bottom sheet)
- `packages/adapters/tilda`
- `packages/widget` → IIFE bundle
- Tilda snippets + ручное тестирование на реальном сайте Tilda

### Фаза 3 — Dashboard, полный ЛК (~100–150 ч)
- Мульти-магазин, credentials, settings
- Analytics, webhook history, logs
- Управление fallback, telemetry opt-out

### Фаза 4 — Hardening (~60–100 ч)
- Retry/backoff, rate limit handling
- Telemetry pipeline end-to-end
- E2E тесты: cart change → recalculate → order
- CI/CD, деплой, баги интеграции с Ozon API

---

## Оценка трудозатрат (часы, с ИИ-агентом)

Оценка для **одного разработчика** (middle+, знает TypeScript/Node), который активно использует ИИ-агент для генерации кода, документации и рефакторинга. Часы — **чистое время работы**, не календарные дни.

### Сводка по фазам

| Фаза | Что входит | Мин | Реалистично | С запасом |
|---|---|---:|---:|---:|
| 0 | Структура, 15+ документов, scaffold | 16 | 24 | 30 |
| 1 | Core, SDK, Gateway, БД | 70 | 105 | 130 |
| 2 | UI Kit, Widget, Tilda Adapter | 60 | 95 | 120 |
| 3 | Dashboard (полный ЛК) | 80 | 120 | 150 |
| 4 | Hardening, E2E, деплой | 45 | 75 | 100 |
| **Итого** | **MVP → production** | **271** | **419** | **530** |

**Реалистичная оценка всего проекта: ~400–450 часов** (около 3–4 месяцев при 4 ч/день или 2–2.5 месяца при 8 ч/день).

### Детализация по компонентам

| Компонент | Часы (с ИИ) | Что ускоряет ИИ | Что остаётся «ручным» |
|---|---:|---|---|
| Монорепо + CI/CD + Docker | 8–12 | scaffold, конфиги | отладка окружения |
| 15 архитектурных документов | 12–20 | черновики, диаграммы | ревью, согласование логики |
| `packages/core` (FSM, events, cache) | 30–45 | boilerplate, тесты | проектирование переходов FSM |
| `packages/sdk` + Ozon Provider v1 | 20–30 | типы, HTTP-клиент | маппинг полей Ozon API |
| `apps/gateway` (proxy, webhook, multi-tenant) | 50–70 | роуты, middleware | webhook flow, шифрование ключей |
| PostgreSQL схема + миграции | 8–12 | Prisma/Drizzle schema | проектирование связей |
| `packages/ui` (desktop + mobile + a11y) | 50–75 | компоненты, стили | UX-полировка, touch-жесты |
| `packages/adapters/tilda` | 15–25 | DOM-хелперы | отладка на живой Tilda |
| `packages/widget` (IIFE bundle) | 6–10 | Vite config | проверка в T123 |
| `apps/dashboard` (полный ЛК) | 80–120 | страницы, формы | UX ЛК, графики аналитики |
| Интеграционное тестирование Ozon | 20–35 | mock-серверы | реальные edge cases API |
| E2E (Tilda + gateway + Ozon sandbox) | 15–25 | тест-скелеты | настройка sandbox, флейки |
| Деплой production | 10–15 | docker-compose, env | DNS, SSL, мониторинг |

### Где ИИ даёт максимальный выигрыш (×2–3 ускорение)

- Scaffold монорепо, package.json, tsconfig, eslint
- Черновики всех `docs/*.md`
- CRUD в gateway и dashboard
- TypeScript типы из Ozon API
- Unit-тесты для state machine и event bus
- UI-компоненты (списки, формы, таблицы в ЛК)

### Где ИИ помогает слабо (×1.1–1.3)

- Отладка `tcart` / ST100 на реальном сайте Tilda
- Поведение Ozon API (429, expired checkout, закрытый ПВЗ)
- Mobile bottom sheet — жесты, scroll, iOS Safari
- Accessibility — ручная проверка screen reader
- Multi-tenant security (утечка ключей между сайтами)
- Performance с 1500+ ПВЗ на карте

### MVP vs Full product

| Scope | Что входит | Часы |
|---|---|---:|
| **MVP** (Фазы 0–2, gateway без ЛК) | Виджет работает, webhook создаёт заказ, конфиг через seed | **~200–250** |
| **Beta** (+ Фаза 3, упрощённый ЛК) | Ключи + настройки + история заказов, без аналитики | **~300–350** |
| **Production** (все фазы) | Полный ЛК, telemetry, E2E, hardening | **~400–450** |
| **С запасом на неизвестное** | Ozon API changes, Tilda updates, баги | **~500–530** |

### Календарное время

| Режим работы | Часов/нед | MVP (~230 ч) | Production (~420 ч) |
|---|---:|---|---|
| Full-time (8 ч/день, 5 дн) | 40 | ~6 недель | ~10–11 недель |
| Part-time (4 ч/день) | 20 | ~12 недель | ~21 неделя |
| Вечера/выходные (~15 ч/нед) | 15 | ~15 недель | ~28 недель |

### Риски, увеличивающие срок

| Риск | Доп. часы |
|---|---:|
| Нет доступа к Ozon sandbox / тестовому кабинету | +20–40 |
| Ozon API меняется в процессе (v2 endpoints) | +15–30 |
| Tilda меняет DOM корзины ST100 | +10–20 |
| Требуется поддержка нескольких карт (Яндекс + 2GIS) | +20–30 |
| Нужна локализация (ru + en) в UI | +10–15 |

### Рекомендуемый порядок для экономии времени

1. **Сначала gateway + Ozon sandbox** — проверить, что API вообще работает с вашим кабинетом (~1 неделя)
2. **Потом core + widget без UI** — state machine + checkout в консоли (~1 неделя)
3. **UI + Tilda** — только когда backend стабилен
4. **Dashboard в конце** — до этого конфиг через seed/env

Так можно получить **рабочий MVP за ~6 недель** part-time вместо ожидания полного ЛК.

---

## Что изменилось относительно v1 плана

| Было | Стало |
|---|---|
| Виджет без backend | Gateway + Dashboard |
| Albato/n8n как посредник | Собственный мини-сервис |
| `data-*` конфиг | ЛК + `site_token` |
| Линейный flow checkout → order | State machine + invalidation rules |
| Вызовы функций | Event bus |
| Нет error/offline/cache | Отдельные архитектурные документы |
| Ozon client в widget | Provider abstraction + adapter v1 |
| Только desktop UI | Mobile bottom sheet + a11y |
