/**
 * Автоматический мигратор базы данных PostgreSQL и детектор расхождений схемы.
 * Запускается автоматически при старте Fastify Gateway.
 * @see docs/DB_ARCHITECTURE.md
 */

import { pool } from './index.js';

interface MigrationStep {
  name: string;
  sql: string;
}

const MIGRATIONS: MigrationStep[] = [
  {
    name: '0000_initial_schema',
    sql: `
      -- 1. Аккаунты продавцов
      CREATE TABLE IF NOT EXISTS accounts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        company_name VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );

      -- 2. Сайты Tilda
      CREATE TABLE IF NOT EXISTS sites (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
        site_token VARCHAR(64) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        domain VARCHAR(255),
        webhook_secret VARCHAR(64) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );

      -- 3. Зашифрованные ключи API Ozon и Яндекс
      CREATE TABLE IF NOT EXISTS site_credentials (
        site_id UUID PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
        ozon_client_id_enc TEXT NOT NULL,
        ozon_api_key_enc TEXT NOT NULL,
        yandex_maps_api_key_enc TEXT,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );

      -- 4. Настройки виджета и доставки
      CREATE TABLE IF NOT EXISTS site_settings (
        site_id UUID PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
        theme VARCHAR(16) DEFAULT 'auto' NOT NULL,
        default_city VARCHAR(100) DEFAULT 'Москва' NOT NULL,
        auto_detect_city BOOLEAN DEFAULT TRUE NOT NULL,
        show_map BOOLEAN DEFAULT TRUE NOT NULL,
        map_provider VARCHAR(32) DEFAULT 'yandex' NOT NULL,
        fallback_mode VARCHAR(32) DEFAULT 'fixed' NOT NULL,
        fixed_delivery_price NUMERIC(10, 2) DEFAULT 350.00 NOT NULL,
        free_delivery_threshold NUMERIC(10, 2),
        delivery_price_markup NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
        telemetry_enabled BOOLEAN DEFAULT TRUE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );

      -- 5. Заказы и доставка Ozon
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
        tilda_tran_id VARCHAR(64) NOT NULL,
        tilda_form_id VARCHAR(64),
        ozon_order_id VARCHAR(64),
        ozon_posting_number VARCHAR(64),
        status VARCHAR(32) DEFAULT 'NEW' NOT NULL,
        pvz_id VARCHAR(64) NOT NULL,
        pvz_address TEXT NOT NULL,
        customer_name VARCHAR(255) NOT NULL,
        customer_phone VARCHAR(32) NOT NULL,
        customer_email VARCHAR(255),
        delivery_price NUMERIC(10, 2) NOT NULL,
        cart_total NUMERIC(10, 2) NOT NULL,
        items JSONB NOT NULL,
        tracking_history JSONB DEFAULT '[]' NOT NULL,
        last_synced_at TIMESTAMP WITH TIME ZONE,
        error_message TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );

      -- Индекс уникальности заказа на сайте Тильды
      CREATE UNIQUE INDEX IF NOT EXISTS site_tran_idx ON orders(site_id, tilda_tran_id);

      -- 6. Журнал входящих Webhook
      CREATE TABLE IF NOT EXISTS webhook_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
        tran_id VARCHAR(64),
        ip_address VARCHAR(45),
        payload JSONB NOT NULL,
        status VARCHAR(32) NOT NULL,
        response_body TEXT,
        error_details TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );

      -- 7. Телеметрия
      CREATE TABLE IF NOT EXISTS telemetry_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
        event_name VARCHAR(64) NOT NULL,
        session_id VARCHAR(64) NOT NULL,
        payload JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `,
  },
  {
    name: '0001_dual_logistics_modes_and_dimensions',
    sql: `
      -- Добавление полей режимов Ozon Logistics и габаритов по умолчанию
      ALTER TABLE site_settings 
        ADD COLUMN IF NOT EXISTS integration_mode VARCHAR(32) DEFAULT 'auto_sku' NOT NULL,
        ADD COLUMN IF NOT EXISTS default_weight_grams INTEGER DEFAULT 500 NOT NULL,
        ADD COLUMN IF NOT EXISTS default_length_cm INTEGER DEFAULT 20 NOT NULL,
        ADD COLUMN IF NOT EXISTS default_width_cm INTEGER DEFAULT 15 NOT NULL,
        ADD COLUMN IF NOT EXISTS default_height_cm INTEGER DEFAULT 10 NOT NULL;
    `,
  },
];

/**
 * Проверка и автоматическое применение миграций PostgreSQL при запуске.
 */
export async function autoMigrateDatabase(): Promise<{
  success: boolean;
  appliedCount: number;
  offline: boolean;
}> {
  let client;
  try {
    // 1. Проверка доступности БД с таймаутом
    client = await pool.connect();
  } catch (err: any) {
    console.warn(
      '⚠️ [DB Migrator] База данных PostgreSQL временно недоступна. Автоматические миграции отложены. Шлюз работает в безопасном Demo/Fallback режиме.'
    );
    return { success: false, appliedCount: 0, offline: true };
  }

  try {
    // 2. Создание системной таблицы учета миграций
    await client.query(`
      CREATE TABLE IF NOT EXISTS _schema_migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `);

    // 3. Получение списка уже выполненных миграций
    const { rows } = await client.query<{ name: string }>(
      'SELECT name FROM _schema_migrations'
    );
    const executedNames = new Set(rows.map((r) => r.name));

    let appliedCount = 0;

    // 4. Последовательное выполнение новых миграций
    for (const migration of MIGRATIONS) {
      if (!executedNames.has(migration.name)) {
        console.log(`⏳ [DB Migrator] Применение миграции: ${migration.name}...`);
        await client.query('BEGIN');
        try {
          await client.query(migration.sql);
          await client.query(
            'INSERT INTO _schema_migrations (name) VALUES ($1)',
            [migration.name]
          );
          await client.query('COMMIT');
          appliedCount++;
          console.log(`✅ [DB Migrator] Миграция ${migration.name} успешно применена.`);
        } catch (mErr: any) {
          await client.query('ROLLBACK');
          console.error(`❌ [DB Migrator] Ошибка в миграции ${migration.name}:`, mErr.message);
          throw mErr;
        }
      }
    }

    // 5. Автоматическая сверка и устранение расхождений структуры (Schema Drift Check)
    await syncSchemaDrift(client);

    if (appliedCount > 0) {
      console.log(`🚀 [DB Migrator] Всего успешно применено новых миграций: ${appliedCount}`);
    } else {
      console.log('✨ [DB Migrator] База данных в актуальном состоянии (расхождений нет).');
    }

    return { success: true, appliedCount, offline: false };
  } catch (error: any) {
    console.error('❌ [DB Migrator Fatal Error]:', error.message);
    return { success: false, appliedCount: 0, offline: false };
  } finally {
    if (client) client.release();
  }
}

/**
 * Проверка колонок и устранение расхождений схемы со структурой в PostgreSQL
 */
async function syncSchemaDrift(client: any): Promise<void> {
  // Проверка колонок в site_settings
  const { rows: siteSettingsCols } = await client.query(`
    SELECT column_name FROM information_schema.columns 
    WHERE table_name = 'site_settings'
  `);
  const colSet = new Set(siteSettingsCols.map((r: any) => r.column_name));

  if (!colSet.has('integration_mode')) {
    await client.query("ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS integration_mode VARCHAR(32) DEFAULT 'auto_sku' NOT NULL;");
  }
  if (!colSet.has('default_weight_grams')) {
    await client.query('ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS default_weight_grams INTEGER DEFAULT 500 NOT NULL;');
  }
  if (!colSet.has('default_length_cm')) {
    await client.query('ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS default_length_cm INTEGER DEFAULT 20 NOT NULL;');
  }
  if (!colSet.has('default_width_cm')) {
    await client.query('ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS default_width_cm INTEGER DEFAULT 15 NOT NULL;');
  }
  if (!colSet.has('default_height_cm')) {
    await client.query('ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS default_height_cm INTEGER DEFAULT 10 NOT NULL;');
  }
}
