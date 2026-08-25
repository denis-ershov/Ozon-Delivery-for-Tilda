/**
 * Drizzle ORM схема PostgreSQL для Ozon Delivery for Tilda Gateway.
 * @see docs/DB_ARCHITECTURE.md
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  numeric,
  integer,
  timestamp,
  jsonb,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Аккаунты продавцов
export const accounts = pgTable('accounts', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  companyName: varchar('company_name', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 2. Сайты Tilda (Multi-tenant)
export const sites = pgTable('sites', {
  id: uuid('id').defaultRandom().primaryKey(),
  accountId: uuid('account_id')
    .notNull()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  siteToken: varchar('site_token', { length: 64 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  domain: varchar('domain', { length: 255 }),
  webhookSecret: varchar('webhook_secret', { length: 64 }).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 3. Зашифрованные ключи API
export const siteCredentials = pgTable('site_credentials', {
  siteId: uuid('site_id')
    .primaryKey()
    .references(() => sites.id, { onDelete: 'cascade' }),
  ozonClientIdEnc: text('ozon_client_id_enc').notNull(),
  ozonApiKeyEnc: text('ozon_api_key_enc').notNull(),
  yandexMapsApiKeyEnc: text('yandex_maps_api_key_enc'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 4. Настройки виджета и доставки
export const siteSettings = pgTable('site_settings', {
  siteId: uuid('site_id')
    .primaryKey()
    .references(() => sites.id, { onDelete: 'cascade' }),
  theme: varchar('theme', { length: 16 }).default('auto').notNull(),
  defaultCity: varchar('default_city', { length: 100 }).default('Москва').notNull(),
  autoDetectCity: boolean('auto_detect_city').default(true).notNull(),
  showMap: boolean('show_map').default(true).notNull(),
  mapProvider: varchar('map_provider', { length: 32 }).default('yandex').notNull(),
  fallbackMode: varchar('fallback_mode', { length: 32 }).default('fixed').notNull(),
  fixedDeliveryPrice: numeric('fixed_delivery_price', { precision: 10, scale: 2 })
    .default('350.00')
    .notNull(),
  freeDeliveryThreshold: numeric('free_delivery_threshold', { precision: 10, scale: 2 }),
  deliveryPriceMarkup: numeric('delivery_price_markup', { precision: 10, scale: 2 })
    .default('0.00')
    .notNull(),
  // Новые поля из практик Ozon Logistics (1С-Битрикс)
  integrationMode: varchar('integration_mode', { length: 32 }).default('auto_sku').notNull(),
  defaultWeightGrams: integer('default_weight_grams').default(500).notNull(),
  defaultLengthCm: integer('default_length_cm').default(20).notNull(),
  defaultWidthCm: integer('default_width_cm').default(15).notNull(),
  defaultHeightCm: integer('default_height_cm').default(10).notNull(),
  telemetryEnabled: boolean('telemetry_enabled').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 5. Заказы и доставка Ozon
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    siteId: uuid('site_id')
      .notNull()
      .references(() => sites.id, { onDelete: 'cascade' }),
    tildaTranId: varchar('tilda_tran_id', { length: 64 }).notNull(),
    tildaFormId: varchar('tilda_form_id', { length: 64 }),
    ozonOrderId: varchar('ozon_order_id', { length: 64 }),
    ozonPostingNumber: varchar('ozon_posting_number', { length: 64 }),
    status: varchar('status', { length: 32 }).default('NEW').notNull(),
    pvzId: varchar('pvz_id', { length: 64 }).notNull(),
    pvzAddress: text('pvz_address').notNull(),
    customerName: varchar('customer_name', { length: 255 }).notNull(),
    customerPhone: varchar('customer_phone', { length: 32 }).notNull(),
    customerEmail: varchar('customer_email', { length: 255 }),
    deliveryPrice: numeric('delivery_price', { precision: 10, scale: 2 }).notNull(),
    cartTotal: numeric('cart_total', { precision: 10, scale: 2 }).notNull(),
    items: jsonb('items').notNull(),
    trackingHistory: jsonb('tracking_history').default('[]').notNull(),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    siteTranIdx: uniqueIndex('site_tran_idx').on(table.siteId, table.tildaTranId),
  })
);

// 6. Журнал Webhook от Tilda
export const webhookLogs = pgTable('webhook_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id')
    .notNull()
    .references(() => sites.id, { onDelete: 'cascade' }),
  tranId: varchar('tran_id', { length: 64 }),
  ipAddress: varchar('ip_address', { length: 45 }),
  payload: jsonb('payload').notNull(),
  status: varchar('status', { length: 32 }).notNull(), // SUCCESS | ERROR | RETRIED
  responseBody: text('response_body'),
  errorDetails: text('error_details'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 7. Логи телеметрии
export const telemetryEvents = pgTable('telemetry_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').references(() => sites.id, { onDelete: 'cascade' }),
  eventName: varchar('event_name', { length: 64 }).notNull(),
  sessionId: varchar('session_id', { length: 64 }).notNull(),
  payload: jsonb('payload'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
