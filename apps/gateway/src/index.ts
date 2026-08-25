/**
 * Точка входа Fastify Gateway сервиса Ozon Delivery for Tilda.
 * @see docs/GATEWAY_ARCHITECTURE.md
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { publicDeliveryRoutes } from './routes/public/delivery.js';
import { tildaWebhookRoutes } from './routes/webhook/tilda.js';
import { adminAuthRoutes } from './routes/admin/auth.js';
import { adminSitesRoutes } from './routes/admin/sites.js';
import { adminOrdersRoutes } from './routes/admin/orders.js';
import { adminWebhooksRoutes } from './routes/admin/webhooks.js';
import { adminAnalyticsRoutes } from './routes/admin/analytics.js';
import { statusSyncerWorker } from './services/status-syncer.js';

const fastify = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
  },
});

// Плагин CORS (разрешаем запросы от виджета и дашборда)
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
  await fastify.listen({ port, host });
  fastify.log.info(`🚀 Gateway server running on http://${host}:${port}`);

  // Запуск фонового опросчика статусов Ozon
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
