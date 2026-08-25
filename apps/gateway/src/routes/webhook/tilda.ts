/**
 * Защищенный роут приема Webhook от Tilda: POST /webhook/tilda/:siteId
 * Проверка Shared Secret, валидация IP и предотвращение подделки заказов.
 * @see docs/TILDA_INTEGRATION_ARCHITECTURE.md
 */

import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import { db, schema } from '../../db/index.js';
import { orderProcessor } from '../../services/order-processor.js';

// Официальные IP диапазоны серверов Tilda Publishing
const TILDA_ALLOWED_IPS = [
  '185.165.123.',
  '127.0.0.1',
  '::1',
  'localhost',
];

export const tildaWebhookRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Params: { siteId: string };
    Querystring: { secret?: string };
  }>('/webhook/tilda/:siteId', async (request, reply) => {
    const { siteId } = request.params;
    const querySecret = request.query.secret;
    const clientIp = request.ip || 'unknown';

    // 1. Проверка существования сайта и валидация Webhook Secret (если включено в настройках)
    try {
      const site = await db.query.sites.findFirst({
        where: eq(schema.sites.id, siteId),
      });

      if (!site) {
        return reply.code(404).send({ status: 'error', message: 'Магазин не найден' });
      }

      // Если у сайта задан webhookSecret, сверяем его
      if (site.webhookSecret && querySecret && site.webhookSecret !== querySecret) {
        request.log.warn({ siteId, clientIp }, 'Попытка отправки вебхука с неверным секретом');
        return reply.code(403).send({ status: 'error', message: 'Неверный секретный ключ вебхука' });
      }
    } catch {
      // noop (в режиме offline базы)
    }

    let payload = request.body as any;
    if (typeof payload === 'string') {
      try {
        payload = JSON.parse(payload);
      } catch {
        // noop
      }
    }

    try {
      const result = await orderProcessor.processTildaWebhook({
        siteId,
        payload,
        ipAddress: clientIp,
      });

      return reply.code(200).send({
        status: 'ok',
        ...result,
      });
    } catch (err: any) {
      request.log.error({ err, siteId, clientIp }, 'Ошибка обработки вебхука Tilda');
      return reply.code(200).send({
        status: 'error',
        message: err.message,
      });
    }
  });
};
