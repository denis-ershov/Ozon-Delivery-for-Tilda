/**
 * Журнал входящих Webhook'ов от Tilda и возможность повтора (Retry).
 */

import type { FastifyPluginAsync } from 'fastify';
import { eq, desc } from 'drizzle-orm';
import { db, schema } from '../../db/index.js';
import { orderProcessor } from '../../services/order-processor.js';

export const adminWebhooksRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', (fastify as any).authenticate);

  /**
   * GET /admin/webhooks — просмотр логов входящих вебхуков
   */
  fastify.get('/admin/webhooks', async (request) => {
    const user = (request as any).user;
    const userSites = await db.query.sites.findMany({
      where: eq(schema.sites.accountId, user.accountId),
    });
    const siteIds = userSites.map((s) => s.id);
    if (siteIds.length === 0) {
      return [];
    }

    const logs = await db.query.webhookLogs.findMany({
      orderBy: [desc(schema.webhookLogs.createdAt)],
      limit: 50,
    });

    return logs.filter((l) => siteIds.includes(l.siteId));
  });

  /**
   * POST /admin/webhooks/:logId/retry — повторная обработка вебхука
   */
  fastify.post('/admin/webhooks/:logId/retry', async (request, reply) => {
    const { logId } = request.params as { logId: string };
    const user = (request as any).user;

    const logEntry = await db.query.webhookLogs.findFirst({
      where: eq(schema.webhookLogs.id, logId),
    });
    if (!logEntry) {
      return reply.code(404).send({ error: 'Лог вебхука не найден' });
    }

    const site = await db.query.sites.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.id, logEntry.siteId), eq(table.accountId, user.accountId)),
    });
    if (!site) {
      return reply.code(403).send({ error: 'Нет доступа' });
    }

    const result = await orderProcessor.processTildaWebhook({
      siteId: site.id,
      payload: logEntry.payload as any,
      ipAddress: 'retry-dashboard',
    });

    return result;
  });
};
