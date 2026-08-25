/**
 * Фабрика провайдеров Ozon с безопасной загрузкой и дешифрованием credentials.
 */

import { eq } from 'drizzle-orm';
import { db, schema } from '../db/index.js';
import { cryptoService } from './crypto.js';
import { OzonProviderV1 } from '@ozon-tilda/provider-ozon';

export class OzonServiceManager {
  private providersCache: Map<string, { provider: OzonProviderV1; expiresAt: number }> = new Map();

  /**
   * Получение инстанса OzonProviderV1 для сайта по siteId или siteToken.
   */
  public async getProviderForSite(
    identifier: { siteId?: string; siteToken?: string }
  ): Promise<{ provider: OzonProviderV1; site: typeof schema.sites.$inferSelect; settings: typeof schema.siteSettings.$inferSelect }> {
    let site;

    if (identifier.siteToken) {
      site = await db.query.sites.findFirst({
        where: eq(schema.sites.siteToken, identifier.siteToken),
      });
    } else if (identifier.siteId) {
      site = await db.query.sites.findFirst({
        where: eq(schema.sites.id, identifier.siteId),
      });
    }

    if (!site || !site.isActive) {
      throw new Error(`Сайт не найден или отключен: ${JSON.stringify(identifier)}`);
    }

    // Загрузка настроек
    let settings = await db.query.siteSettings.findFirst({
      where: eq(schema.siteSettings.siteId, site.id),
    });

    if (!settings) {
      // Инициализация дефолтных настроек при первом обращении
      const [inserted] = await db
        .insert(schema.siteSettings)
        .values({
          siteId: site.id,
        })
        .returning();
      settings = inserted!;
    }

    // Проверка кеша инстансов
    const cached = this.providersCache.get(site.id);
    if (cached && Date.now() < cached.expiresAt) {
      return { provider: cached.provider, site, settings };
    }

    // Загрузка зашифрованных ключей
    const creds = await db.query.siteCredentials.findFirst({
      where: eq(schema.siteCredentials.siteId, site.id),
    });

    if (!creds || !creds.ozonClientIdEnc || !creds.ozonApiKeyEnc) {
      throw new Error(`Ключи Ozon API не настроены для сайта: ${site.name} (${site.id})`);
    }

    const clientId = cryptoService.decrypt(creds.ozonClientIdEnc);
    const apiKey = cryptoService.decrypt(creds.ozonApiKeyEnc);

    const provider = new OzonProviderV1({
      clientId,
      apiKey,
    });

    // Кешируем инстанс на 10 минут
    this.providersCache.set(site.id, {
      provider,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    return { provider, site, settings };
  }

  public invalidateCache(siteId: string): void {
    this.providersCache.delete(siteId);
  }
}

export const ozonServiceManager = new OzonServiceManager();
