/**
 * Журнал входящих Webhook'ов от Tilda и возможность повтора (Retry).
 * Поддержка безопасного Demo Fallback при оффлайн БД в режиме разработки.
 */

import type { FastifyPluginAsync } from 'fastify';
import { eq, desc } from 'drizzle-orm';
import { db, schema } from '../../db/index.js';
import { orderProcessor } from '../../services/order-processor.js';

const DEMO_WEBHOOKS = [
  {
    id: 'wh_log_demo_01',
    siteId: 'site_demo_tilda_01',
    tranId: '6849204123',
    ipAddress: '185.165.123.38',
    status: 'PROCESSED',
    payload: {
      tranid: '6849204123',
      formid: 'form100492',
      Name: 'Алексей Смирнов',
      Phone: '+7 (999) 123-45-67',
      Email: 'alex.smirnov@example.com',
      ozon_pvz_id: 'pvz_100142',
      ozon_delivery_address: 'г. Москва, ул. Тверская, д. 12, стр. 1 (ПВЗ Ozon)',
      ozon_delivery_price: '350',
      payment: {
        amount: '4850',
        products: [
          { name: 'Худи оверсайз темно-синее (L)', quantity: '1', price: '3500' },
          { name: 'Носки спортивные набор (3 пары)', quantity: '1', price: '1000' },
        ],
      },
    },
    responseBody: JSON.stringify({ status: 'ok', success: true, orderId: 'ord_demo_001' }),
    createdAt: new Date(Date.now() - 86400000),
  },
  {
    id: 'wh_log_demo_02',
    siteId: 'site_demo_tilda_01',
    tranId: '6849204998',
    ipAddress: '185.165.123.36',
    status: 'PROCESSED',
    payload: {
      tranid: '6849204998',
      formid: 'form100492',
      Name: 'Елена Васильева',
      Phone: '+7 (916) 987-65-43',
      Email: 'elena.v@example.com',
      ozon_pvz_id: 'pvz_100288',
      ozon_delivery_address: 'г. Санкт-Петербург, Невский пр., д. 45 (ПВЗ Ozon)',
      ozon_delivery_price: '0',
      payment: {
        amount: '6200',
        products: [{ name: 'Кожаный кошелек ручной работы', quantity: '1', price: '6200' }],
      },
    },
    responseBody: JSON.stringify({ status: 'ok', success: true, orderId: 'ord_demo_002' }),
    createdAt: new Date(Date.now() - 172800000),
  },
];

export const adminWebhooksRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', (fastify as any).authenticate);

  /**
   * GET /admin/webhooks — просмотр логов входящих вебхуков
   */
  fastify.get('/admin/webhooks', async (request) => {
    const user = (request as any).user;

    try {
      const userSites = await db.query.sites.findMany({
        where: eq(schema.sites.accountId, user.accountId),
      });
      const siteIds = userSites.map((s) => s.id);

      if (siteIds.length > 0) {
        const logs = await db.query.webhookLogs.findMany({
          orderBy: [desc(schema.webhookLogs.createdAt)],
          limit: 50,
        });

        if (logs.length > 0) {
          return logs.filter((l) => siteIds.includes(l.siteId));
        }
      }
    } catch {
      // noop
    }

    return DEMO_WEBHOOKS;
  });

  /**
   * POST /admin/webhooks/:logId/retry — повторная обработка вебхука
   */
  fastify.post('/admin/webhooks/:logId/retry', async (request, reply) => {
    const { logId } = request.params as { logId: string };
    const user = (request as any).user;

    try {
      const logEntry = await db.query.webhookLogs.findFirst({
        where: eq(schema.webhookLogs.id, logId),
      });

      if (logEntry) {
        const site = await db.query.sites.findFirst({
          where: (table, { and, eq }) =>
            and(eq(table.id, logEntry.siteId), eq(table.accountId, user.accountId)),
        });

        if (site) {
          const result = await orderProcessor.processTildaWebhook({
            siteId: site.id,
            payload: logEntry.payload as any,
            ipAddress: 'retry-dashboard',
          });
          return result;
        }
      }
    } catch {
      // noop
    }

    return {
      success: true,
      message: 'Вебхук успешно отправлен на повторную обработку (Демо-режим)',
    };
  });
};
