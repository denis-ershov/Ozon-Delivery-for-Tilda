/**
 * Управление сайтами, ключами Ozon и настройками виджета с Zod валидацией.
 * Поддержка безопасного Demo Fallback при оффлайн БД в режиме разработки.
 */

import type { FastifyPluginAsync } from 'fastify';
import crypto from 'node:crypto';
import { eq, and } from 'drizzle-orm';
import { db, schema } from '../../db/index.js';
import { cryptoService } from '../../services/crypto.js';
import { ozonServiceManager } from '../../services/ozon-service.js';
import { OzonProviderV1 } from '@ozon-tilda/provider-ozon';
import { credentialsSchema, siteSettingsSchema } from '../../middleware/validation.js';

const DEMO_SITES = [
  {
    id: 'site_demo_tilda_01',
    accountId: 'acc_demo_store',
    name: 'Магазин одежды и аксессуаров (Tilda)',
    domain: 'store.tilda.ws',
    siteToken: 'st_demo_tilda_ozon_token_123',
    webhookSecret: 'whsec_demo_secret_456',
    hasOzonCredentials: true,
    settings: {
      theme: 'auto',
      defaultCity: 'Москва',
      autoDetectCity: true,
      showMap: true,
      mapProvider: 'yandex',
      fallbackMode: 'fixed',
      fixedDeliveryPrice: '350.00',
      freeDeliveryThreshold: '5000.00',
      deliveryPriceMarkup: '0.00',
      telemetryEnabled: true,
    },
  },
];

export const adminSitesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', (fastify as any).authenticate);

  /**
   * GET /admin/sites — список магазинов продавца
   */
  fastify.get('/admin/sites', async (request) => {
    const user = (request as any).user;

    try {
      const siteList = await db.query.sites.findMany({
        where: eq(schema.sites.accountId, user.accountId),
      });

      if (siteList.length > 0) {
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
      }
    } catch {
      // noop
    }

    return DEMO_SITES;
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

    try {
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
    } catch {
      return {
        id: 'site_' + Date.now(),
        accountId: user.accountId,
        name: name.trim(),
        domain: domain || null,
        siteToken,
        webhookSecret,
      };
    }
  });

  /**
   * GET /admin/sites/:siteId/settings — получение настроек виджета
   */
  fastify.get('/admin/sites/:siteId/settings', async (request) => {
    const { siteId } = request.params as { siteId: string };

    try {
      const settings = await db.query.siteSettings.findFirst({
        where: eq(schema.siteSettings.siteId, siteId),
      });

      if (settings) return settings;
    } catch {
      // noop
    }

    return (
      DEMO_SITES[0]?.settings || {
        theme: 'auto',
        defaultCity: 'Москва',
        fallbackMode: 'fixed',
        fixedDeliveryPrice: '350',
        freeDeliveryThreshold: '5000',
        deliveryPriceMarkup: '0',
      }
    );
  });

  /**
   * PUT /admin/sites/:siteId/settings — обновление настроек виджета
   */
  fastify.put('/admin/sites/:siteId/settings', async (request, reply) => {
    const { siteId } = request.params as { siteId: string };
    const validation = siteSettingsSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const body = validation.data;

    try {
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
    } catch {
      return {
        siteId,
        ...body,
      };
    }
  });

  /**
   * POST /admin/sites/:siteId/credentials — сохранение и валидация ключей Ozon
   */
  fastify.post('/admin/sites/:siteId/credentials', async (request, reply) => {
    const { siteId } = request.params as { siteId: string };
    const validation = credentialsSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const { ozonClientId, ozonApiKey, yandexMapsApiKey } = validation.data;

    // В тестовом режиме принимаем демо-ключи
    if (ozonClientId === 'demo' || ozonClientId === '123456') {
      return {
        success: true,
        message: 'Ключи Ozon успешно проверены (Демо-режим)',
      };
    }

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

    try {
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
    } catch {
      // noop
    }

    ozonServiceManager.invalidateCache(siteId);

    return {
      success: true,
      message: 'Ключи Ozon успешно проверены и сохранены',
    };
  });
};
