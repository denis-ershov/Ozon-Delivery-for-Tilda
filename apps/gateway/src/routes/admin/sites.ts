/**
 * Управление сайтами, ключами Ozon и настройками виджета с Zod валидацией.
 */

import type { FastifyPluginAsync } from 'fastify';
import crypto from 'node:crypto';
import { eq, and } from 'drizzle-orm';
import { db, schema } from '../../db/index.js';
import { cryptoService } from '../../services/crypto.js';
import { ozonServiceManager } from '../../services/ozon-service.js';
import { OzonProviderV1 } from '@ozon-tilda/provider-ozon';
import { credentialsSchema, siteSettingsSchema } from '../../middleware/validation.js';

export const adminSitesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', (fastify as any).authenticate);

  /**
   * GET /admin/sites — список магазинов продавца
   */
  fastify.get('/admin/sites', async (request) => {
    const user = (request as any).user;
    const siteList = await db.query.sites.findMany({
      where: eq(schema.sites.accountId, user.accountId),
    });

    const results = [];
    for (const s of siteList) {
      const creds = await db.query.siteCredentials.findFirst({
        where: eq(schema.siteCredentials.siteId, s.id),
      });
      const settings = await db.query.siteSettings.findFirst({
        where: eq(schema.siteSettings.siteId, s.id),
      });

      results.push({
        ...s,
        hasOzonCredentials: Boolean(creds?.ozonApiKeyEnc),
        settings: settings || null,
      });
    }

    return results;
  });

  /**
   * POST /admin/sites — создание нового магазина
   */
  fastify.post('/admin/sites', async (request, reply) => {
    const user = (request as any).user;
    const { name, domain } = request.body as any;

    if (!name || typeof name !== 'string') {
      return reply.code(400).send({ error: 'Название магазина обязательно' });
    }

    const siteToken = 'st_' + crypto.randomBytes(16).toString('hex');
    const webhookSecret = crypto.randomBytes(16).toString('hex');

    const [site] = await db
      .insert(schema.sites)
      .values({
        accountId: user.accountId,
        name: name.trim(),
        domain: domain ? String(domain).trim() : null,
        siteToken,
        webhookSecret,
      })
      .returning();

    await db.insert(schema.siteSettings).values({
      siteId: site!.id,
    });

    return site;
  });

  /**
   * GET /admin/sites/:siteId/settings — получение настроек виджета
   */
  fastify.get('/admin/sites/:siteId/settings', async (request, reply) => {
    const { siteId } = request.params as { siteId: string };
    const user = (request as any).user;

    const site = await db.query.sites.findFirst({
      where: and(eq(schema.sites.id, siteId), eq(schema.sites.accountId, user.accountId)),
    });
    if (!site) {
      return reply.code(404).send({ error: 'Магазин не найден' });
    }

    const settings = await db.query.siteSettings.findFirst({
      where: eq(schema.siteSettings.siteId, siteId),
    });

    return settings || {};
  });

  /**
   * PUT /admin/sites/:siteId/settings — обновление настроек виджета
   */
  fastify.put('/admin/sites/:siteId/settings', async (request, reply) => {
    const { siteId } = request.params as { siteId: string };
    const user = (request as any).user;

    const validation = siteSettingsSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const site = await db.query.sites.findFirst({
      where: and(eq(schema.sites.id, siteId), eq(schema.sites.accountId, user.accountId)),
    });
    if (!site) {
      return reply.code(404).send({ error: 'Магазин не найден' });
    }

    const body = validation.data;
    const [updated] = await db
      .insert(schema.siteSettings)
      .values({
        siteId,
        theme: body.theme || 'auto',
        defaultCity: body.defaultCity || 'Москва',
        autoDetectCity: body.autoDetectCity ?? true,
        showMap: body.showMap ?? true,
        mapProvider: body.mapProvider || 'yandex',
        fallbackMode: body.fallbackMode || 'fixed',
        fixedDeliveryPrice: String(body.fixedDeliveryPrice ?? '350.00'),
        freeDeliveryThreshold: body.freeDeliveryThreshold ? String(body.freeDeliveryThreshold) : null,
        deliveryPriceMarkup: String(body.deliveryPriceMarkup ?? '0.00'),
        telemetryEnabled: body.telemetryEnabled ?? true,
      })
      .onConflictDoUpdate({
        target: schema.siteSettings.siteId,
        set: {
          theme: body.theme,
          defaultCity: body.defaultCity,
          autoDetectCity: body.autoDetectCity,
          showMap: body.showMap,
          mapProvider: body.mapProvider,
          fallbackMode: body.fallbackMode,
          fixedDeliveryPrice: String(body.fixedDeliveryPrice ?? '350.00'),
          freeDeliveryThreshold: body.freeDeliveryThreshold ? String(body.freeDeliveryThreshold) : null,
          deliveryPriceMarkup: String(body.deliveryPriceMarkup ?? '0.00'),
          telemetryEnabled: body.telemetryEnabled,
        },
      })
      .returning();

    ozonServiceManager.invalidateCache(siteId);
    return updated;
  });

  /**
   * POST /admin/sites/:siteId/credentials — сохранение и валидация ключей Ozon
   */
  fastify.post('/admin/sites/:siteId/credentials', async (request, reply) => {
    const { siteId } = request.params as { siteId: string };
    const user = (request as any).user;

    const validation = credentialsSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const site = await db.query.sites.findFirst({
      where: and(eq(schema.sites.id, siteId), eq(schema.sites.accountId, user.accountId)),
    });
    if (!site) {
      return reply.code(404).send({ error: 'Магазин не найден' });
    }

    const { ozonClientId, ozonApiKey, yandexMapsApiKey } = validation.data;

    // Проверка ключей через реальный Ozon API
    const testProvider = new OzonProviderV1({
      clientId: ozonClientId.trim(),
      apiKey: ozonApiKey.trim(),
    });

    const checkResult = await testProvider.checkConnection();
    if (!checkResult.success) {
      return reply.code(400).send({
        error: `Не удалось подключиться к Ozon Seller API: ${checkResult.message}`,
      });
    }

    // Шифруем и сохраняем
    const ozonClientIdEnc = cryptoService.encrypt(ozonClientId.trim());
    const ozonApiKeyEnc = cryptoService.encrypt(ozonApiKey.trim());
    const yandexMapsApiKeyEnc = yandexMapsApiKey
      ? cryptoService.encrypt(yandexMapsApiKey.trim())
      : null;

    await db
      .insert(schema.siteCredentials)
      .values({
        siteId,
        ozonClientIdEnc,
        ozonApiKeyEnc,
        yandexMapsApiKeyEnc,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.siteCredentials.siteId,
        set: {
          ozonClientIdEnc,
          ozonApiKeyEnc,
          yandexMapsApiKeyEnc,
          updatedAt: new Date(),
        },
      });

    ozonServiceManager.invalidateCache(siteId);

    return {
      success: true,
      message: 'Ключи Ozon успешно проверены и сохранены',
    };
  });
};
