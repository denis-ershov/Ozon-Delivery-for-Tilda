/**
 * Роут приема Webhook от Tilda: POST /webhook/tilda/:siteId
 */

import type { FastifyPluginAsync } from 'fastify';
import { orderProcessor } from '../../services/order-processor.js';

export const tildaWebhookRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Params: { siteId: string };
  }>('/webhook/tilda/:siteId', async (request, reply) => {
    const { siteId } = request.params;
    let payload = request.body as any;

    // Tilda иногда шлет данные как application/x-www-form-urlencoded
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
        ipAddress: request.ip,
      });

      // Tilda ожидает ответ со статусом "ok"
      return reply.code(200).send({
        status: 'ok',
        ...result,
      });
    } catch (err: any) {
      request.log.error({ err, siteId }, 'Tilda webhook processing error');
      return reply.code(200).send({
        status: 'error',
        message: err.message,
      });
    }
  });
};
