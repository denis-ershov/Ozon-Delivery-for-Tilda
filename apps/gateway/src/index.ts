/**
 * Точка входа Fastify Gateway сервиса Ozon Delivery for Tilda.
 * Защищенный контур API (Helmet, Rate Limit, CORS, Domain-Locking, 152-ФЗ).
 * Автоматический запуск и сверка миграций PostgreSQL при старте.
 * @see docs/GATEWAY_ARCHITECTURE.md
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import { autoMigrateDatabase } from './db/migrator.js';
import { publicDeliveryRoutes } from './routes/public/delivery.js';
import { tildaWebhookRoutes } from './routes/webhook/tilda.js';
import { adminAuthRoutes } from './routes/admin/auth.js';
import { adminSitesRoutes } from './routes/admin/sites.js';
import { adminOrdersRoutes } from './routes/admin/orders.js';
import { adminWebhooksRoutes } from './routes/admin/webhooks.js';
import { adminAnalyticsRoutes } from './routes/admin/analytics.js';
import { statusSyncerWorker } from './services/status-syncer.js';

const isProduction = process.env.NODE_ENV === 'production';

const fastify = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    // Маскирование чувствительных данных в логах (152-ФЗ)
    redact: [
      'req.headers.authorization',
      'req.headers["x-site-token"]',
      'body.password',
      'body.ozonApiKey',
      'body.phone',
      'body.customerPhone',
      'body.email',
      'body.customerEmail',
    ],
  },
  trustProxy: true,
});

// Защитные HTTP-заголовки (OWASP Secure Headers)
await fastify.register(helmet, {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://api-maps.yandex.ru', 'https://yandex.st'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      connectSrc: ["'self'", 'https://api-seller.ozon.ru', 'https://api-maps.yandex.ru'],
    },
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  hsts: isProduction ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
});

// Защита от DDoS и спам-запросов (Rate Limiting)
await fastify.register(rateLimit, {
  max: 120, // 120 запросов в минуту на IP
  timeWindow: '1 minute',
  errorResponseBuilder: () => ({
    statusCode: 429,
    error: 'Слишком много запросов. Пожалуйста, подождите минуту перед повторной попыткой.',
  }),
});

// Плагин CORS
await fastify.register(cors, {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
});

// Плагин JWT
await fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'ozon_tilda_jwt_secret_change_in_production!',
});

// Декоратор аутентификации
fastify.decorate('authenticate', async (request: any, reply: any) => {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.code(401).send({ error: 'Требуется авторизация' });
  }
});

// Health check endpoints
fastify.get('/healthz', async () => ({ status: 'ok', uptime: process.uptime() }));
fastify.get('/readyz', async () => ({ status: 'ready' }));

// Регистрация роутов
await fastify.register(publicDeliveryRoutes);
await fastify.register(tildaWebhookRoutes);
await fastify.register(adminAuthRoutes);
await fastify.register(adminSitesRoutes);
await fastify.register(adminOrdersRoutes);
await fastify.register(adminWebhooksRoutes);
await fastify.register(adminAnalyticsRoutes);

const port = Number(process.env.GATEWAY_PORT || 3001);
const host = process.env.HOST || '0.0.0.0';

try {
  // 1. Автоматический запуск миграций и сверка схемы БД при старте
  await autoMigrateDatabase();

  // 2. Старт HTTP-сервера Fastify
  await fastify.listen({ port, host });
  fastify.log.info(`🚀 Gateway server running on http://${host}:${port}`);

  // 3. Запуск фонового опросчика статусов Ozon
  statusSyncerWorker.start();
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}

// Graceful shutdown
const shutdown = async () => {
  statusSyncerWorker.stop();
  await fastify.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
