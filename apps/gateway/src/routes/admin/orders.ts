/**
 * Управление и трекинг заказов для Личного Кабинета Продавца.
 */

import type { FastifyPluginAsync } from 'fastify';
import { eq, desc, and, ilike, or } from 'drizzle-orm';
import { db, schema } from '../../db/index.js';
import { ozonServiceManager } from '../../services/ozon-service.js';

export const adminOrdersRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', (fastify as any).authenticate);

  /**
   * GET /admin/orders — список заказов с фильтрацией и пагинацией
   */
  fastify.get('/admin/orders', async (request) => {
    const user = (request as any).user;
    const query = request.query as {
      siteId?: string;
      status?: string;
      search?: string;
      page?: string;
      limit?: string;
    };

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const offset = (page - 1) * limit;

    // Сайты текущего продавца
    const userSites = await db.query.sites.findMany({
      where: eq(schema.sites.accountId, user.accountId),
    });
    const siteIds = userSites.map((s) => s.id);
    if (siteIds.length === 0) {
      return { items: [], total: 0, page, limit };
    }

    const conditions = [];
    if (query.siteId && siteIds.includes(query.siteId)) {
      conditions.push(eq(schema.orders.siteId, query.siteId));
    }
    if (query.status) {
      conditions.push(eq(schema.orders.status, query.status));
    }

    let orderList = await db.query.orders.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: [desc(schema.orders.createdAt)],
      limit,
      offset,
    });

    // Фильтруем только по сайтам продавца
    orderList = orderList.filter((o) => siteIds.includes(o.siteId));

    if (query.search) {
      const q = query.search.toLowerCase();
      orderList = orderList.filter(
        (o) =>
          o.tildaTranId.toLowerCase().includes(q) ||
          (o.ozonPostingNumber && o.ozonPostingNumber.toLowerCase().includes(q)) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q)
      );
    }

    return {
      items: orderList,
      page,
      limit,
    };
  });

  /**
   * GET /admin/orders/:orderId — детальная карточка заказа
   */
  fastify.get('/admin/orders/:orderId', async (request, reply) => {
    const { orderId } = request.params as { orderId: string };
    const user = (request as any).user;

    const order = await db.query.orders.findFirst({
      where: eq(schema.orders.id, orderId),
    });
    if (!order) {
      return reply.code(404).send({ error: 'Заказ не найден' });
    }

    const site = await db.query.sites.findFirst({
      where: and(eq(schema.sites.id, order.siteId), eq(schema.sites.accountId, user.accountId)),
    });
    if (!site) {
      return reply.code(403).send({ error: 'Нет доступа к заказу' });
    }

    return {
      ...order,
      siteName: site.name,
    };
  });

  /**
   * POST /admin/orders/:orderId/sync — принудительная синхронизация статуса с Ozon
   */
  fastify.post('/admin/orders/:orderId/sync', async (request, reply) => {
    const { orderId } = request.params as { orderId: string };
    const user = (request as any).user;

    const order = await db.query.orders.findFirst({
      where: eq(schema.orders.id, orderId),
    });
    if (!order) {
      return reply.code(404).send({ error: 'Заказ не найден' });
    }

    const site = await db.query.sites.findFirst({
      where: and(eq(schema.sites.id, order.siteId), eq(schema.sites.accountId, user.accountId)),
    });
    if (!site) {
      return reply.code(403).send({ error: 'Нет доступа к заказу' });
    }

    if (!order.ozonPostingNumber) {
      return reply.code(400).send({ error: 'У заказа нет номера отправления Ozon' });
    }

    const { provider } = await ozonServiceManager.getProviderForSite({ siteId: order.siteId });
    const info = await provider.getOrderInfo(order.ozonPostingNumber);

    const [updated] = await db
      .update(schema.orders)
      .set({
        status: info.status,
        trackingHistory: info.trackingHistory,
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.orders.id, orderId))
      .returning();

    return {
      success: true,
      order: updated,
    };
  });
};
