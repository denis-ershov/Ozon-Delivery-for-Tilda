/**
 * Публичные API эндпоинты для клиентского виджета (T123).
 * Авторизация по site_token.
 */

import type { FastifyPluginAsync } from 'fastify';
import { ozonServiceManager } from '../../services/ozon-service.js';
import { cacheService } from '../../services/cache.js';
import { db, schema } from '../../db/index.js';
import {
  deliveryCheckSchema,
  deliveryPointsSchema,
  deliveryCheckoutSchema,
} from '../../middleware/validation.js';

export const publicDeliveryRoutes: FastifyPluginAsync = async (fastify) => {
  // Middleware для извлечения site_token
  fastify.addHook('preHandler', async (request, reply) => {
    if (request.url.startsWith('/v1/telemetry')) {
      return;
    }
    const token =
      (request.headers['x-site-token'] as string) ||
      (request.query as { site_token?: string })?.site_token;

    if (!token) {
      return reply.code(401).send({ error: 'Missing site_token in headers or query' });
    }
    (request as any).siteToken = token;
  });

  /**
   * GET /v1/config — получение публичного конфига виджета
   */
  fastify.get('/v1/config', async (request, reply) => {
    const siteToken = (request as any).siteToken;
    const { site, settings } = await ozonServiceManager.getProviderForSite({ siteToken });

    const creds = await db.query.siteCredentials.findFirst({
      where: (table, { eq }) => eq(table.siteId, site.id),
    });

    return {
      siteToken: site.siteToken,
      theme: settings.theme,
      defaultCity: settings.defaultCity,
      autoDetectCity: settings.autoDetectCity,
      showMap: settings.showMap,
      mapProvider: settings.mapProvider,
      yandexMapsApiKey: creds?.yandexMapsApiKeyEnc ? 'configured' : undefined,
      fallbackMode: settings.fallbackMode,
      fixedDeliveryPrice: Number(settings.fixedDeliveryPrice),
      freeDeliveryThreshold: settings.freeDeliveryThreshold
        ? Number(settings.freeDeliveryThreshold)
        : null,
      deliveryPriceMarkup: Number(settings.deliveryPriceMarkup),
      telemetryEnabled: settings.telemetryEnabled,
      debug: false,
    };
  });

  /**
   * POST /v1/delivery/check — проверка доступности доставки по номеру телефона
   */
  fastify.post('/v1/delivery/check', async (request, reply) => {
    const siteToken = (request as any).siteToken;
    const validation = deliveryCheckSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const { provider } = await ozonServiceManager.getProviderForSite({ siteToken });
    return provider.checkDelivery({ phone: validation.data.phone });
  });

  /**
   * POST /v1/delivery/points — получение списка ПВЗ города с кешированием в Redis
   */
  fastify.post('/v1/delivery/points', async (request, reply) => {
    const siteToken = (request as any).siteToken;
    const validation = deliveryPointsSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const city = validation.data.city.trim();
    const cacheKey = `site:${siteToken}:city:${city.toLowerCase()}:points`;
    const cachedPoints = await cacheService.get<any[]>(cacheKey);
    if (cachedPoints) {
      return cachedPoints;
    }

    const { provider } = await ozonServiceManager.getProviderForSite({ siteToken });
    const points = await provider.getPoints({ city });

    if (points.length > 0) {
      await cacheService.set(cacheKey, points, 24 * 3600);
    }

    return points;
  });

  /**
   * POST /v1/delivery/checkout — расчет вариантов и стоимости доставки
   */
  fastify.post('/v1/delivery/checkout', async (request, reply) => {
    const siteToken = (request as any).siteToken;
    const validation = deliveryCheckoutSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const { provider, settings } = await ozonServiceManager.getProviderForSite({ siteToken });
    const result = await provider.calculateCheckout(validation.data);

    const markup = Number(settings.deliveryPriceMarkup || 0);
    const freeThreshold = settings.freeDeliveryThreshold
      ? Number(settings.freeDeliveryThreshold)
      : null;

    const cartSum = validation.data.items.reduce(
      (acc, it) => acc + Number(it.price || 0) * Number(it.quantity || 1),
      0
    );

    let finalPrice = result.price + markup;
    if (freeThreshold !== null && cartSum >= freeThreshold) {
      finalPrice = 0;
    }

    return {
      ...result,
      price: Math.max(0, finalPrice),
    };
  });

  /**
   * POST /v1/telemetry — прием анонимных событий
   */
  fastify.post('/v1/telemetry', async (request, reply) => {
    const body = request.body as { events?: any[] };
    if (body.events && Array.isArray(body.events)) {
      for (const ev of body.events) {
        try {
          await db.insert(schema.telemetryEvents).values({
            eventName: ev.eventName || 'unknown',
            sessionId: ev.sessionId || 'anonymous',
            payload: ev.payload || {},
          });
        } catch {
          // noop
        }
      }
    }
    return reply.code(204).send();
  });
};
