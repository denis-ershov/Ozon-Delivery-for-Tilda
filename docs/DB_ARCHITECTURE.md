# DB Architecture (PostgreSQL + Drizzle ORM + Auto-Migrator)

Схема базы данных и система автоматических миграций для сервиса Ozon Delivery for Tilda.

## 1. Диаграмма сущностей (ERD)

```mermaid
erDiagram
    accounts ||--o{ sites : "has"
    sites ||--|| site_credentials : "owns"
    sites ||--|| site_settings : "configures"
    sites ||--o{ orders : "processes"
    sites ||--o{ webhook_logs : "records"
    sites ||--o{ telemetry_events : "tracks"

    accounts {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar company_name
        timestamp created_at
    }

    sites {
        uuid id PK
        uuid account_id FK
        varchar site_token UK
        varchar name
        varchar domain
        varchar webhook_secret
        boolean is_active
        timestamp created_at
    }

    site_credentials {
        uuid site_id PK, FK
        text ozon_client_id_enc
        text ozon_api_key_enc
        text yandex_maps_api_key_enc
        timestamp updated_at
    }

    site_settings {
        uuid site_id PK, FK
        varchar theme
        varchar default_city
        boolean auto_detect_city
        boolean show_map
        varchar map_provider
        varchar fallback_mode
        numeric fixed_delivery_price
        numeric free_delivery_threshold
        numeric delivery_price_markup
        varchar integration_mode
        integer default_weight_grams
        integer default_length_cm
        integer default_width_cm
        integer default_height_cm
        boolean telemetry_enabled
    }

    orders {
        uuid id PK
        uuid site_id FK
        varchar tilda_tran_id
        varchar tilda_form_id
        varchar ozon_order_id
        varchar ozon_posting_number
        varchar status
        varchar pvz_id
        text pvz_address
        varchar customer_name
        varchar customer_phone
        varchar customer_email
        numeric delivery_price
        numeric cart_total
        jsonb items
        jsonb tracking_history
        timestamp last_synced_at
        text error_message
        timestamp created_at
    }

    webhook_logs {
        uuid id PK
        uuid site_id FK
        varchar tran_id
        varchar ip_address
        jsonb payload
        varchar status
        text response_body
        text error_details
        timestamp created_at
    }
```

## 2. Автоматические миграции и сверка расхождений (Schema Drift Detection)

При запуске сервера Fastify Gateway модуль [`apps/gateway/src/db/migrator.ts`](file:///e:/DEV/Project/Ozon%20Delivery%20for%20Tilda/apps/gateway/src/db/migrator.ts) автоматически:
1. **Проверяет доступность базы данных:** при недоступности PostgreSQL сервер переходит в безопасный Demo/Fallback режим без сбоя процесса.
2. **Создает системную таблицу `_schema_migrations`**, если она еще не создана.
3. **Выполняет первичную миграцию `0000_initial_schema`:** гарантирует создание всех таблиц, связей `ON DELETE CASCADE` и уникальных индексов (`site_tran_idx`).
4. **Применяет инкрементальные миграции:** версионирует каждое DDL изменение в изолированной транзакции (`BEGIN ... COMMIT / ROLLBACK`).
5. **Выполняет сверку расхождений структуры (`syncSchemaDrift`):** проверяет реальные колонки в `information_schema.columns` и автоматически добавляет отсутствующие поля через `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.
