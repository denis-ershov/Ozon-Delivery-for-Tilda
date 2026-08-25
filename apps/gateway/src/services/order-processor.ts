/**
 * Сервис обработки заказов и вебхуков Tilda.
 * @see docs/TILDA_INTEGRATION_ARCHITECTURE.md
 */

import { eq, and } from 'drizzle-orm';
import { db, schema } from '../db/index.js';
import { ozonServiceManager } from './ozon-service.js';

export interface TildaWebhookProduct {
  name: string;
  quantity: string | number;
  price: string | number;
  externalid?: string;
  sku?: string | number;
  weight?: string | number;
}

export interface TildaWebhookPayload {
  tranid: string;
  formid?: string;
  Name?: string;
  Phone?: string;
  Email?: string;
  Comments?: string;
  ozon_pvz_id?: string | number;
  ozon_delivery_price?: string | number;
  ozon_delivery_address?: string;
  payment?: {
    products?: TildaWebhookProduct[];
    amount?: string | number;
  };
  products?: TildaWebhookProduct[];
  [key: string]: any;
}

export class OrderProcessor {
  /**
   * Обработка входящего POST-запроса от Tilda Webhook.
   */
  public async processTildaWebhook(params: {
    siteId: string;
    payload: TildaWebhookPayload;
    ipAddress?: string;
  }): Promise<{ success: boolean; orderId?: string; message: string }> {
    const { siteId, payload, ipAddress } = params;
    const tranId = String(payload.tranid || payload['payment[tranid]'] || `gen_${Date.now()}`);

    // 1. Фиксация сырого лога вебхука
    const [logEntry] = await db
      .insert(schema.webhookLogs)
      .values({
        siteId,
        tranId,
        ipAddress: ipAddress || 'unknown',
        payload,
        status: 'PENDING',
      })
      .returning();

    try {
      // 2. Проверка идемпотентности (не обрабатываем повторно существующий заказ)
      const existingOrder = await db.query.orders.findFirst({
        where: and(
          eq(schema.orders.siteId, siteId),
          eq(schema.orders.tildaTranId, tranId)
        ),
      });

      if (existingOrder && existingOrder.status !== 'ERROR') {
        await db
          .update(schema.webhookLogs)
          .set({
            status: 'ALREADY_PROCESSED',
            responseBody: JSON.stringify({
              status: 'ok',
              message: 'Order already processed',
              orderId: existingOrder.id,
            }),
          })
          .where(eq(schema.webhookLogs.id, logEntry!.id));

        return {
          success: true,
          orderId: existingOrder.id,
          message: 'Заказ уже был успешно обработан ранее',
        };
      }

      // 3. Извлечение полей заказа и доставки
      const customerName = payload.Name || payload.name || 'Покупатель Tilda';
      const customerPhone = String(payload.Phone || payload.phone || '').replace(/[^\d+]/g, '');
      const customerEmail = payload.Email || payload.email || undefined;
      const pvzId = String(payload.ozon_pvz_id || payload['payment[ozon_pvz_id]'] || '');
      const pvzAddress = String(
        payload.ozon_delivery_address || payload['payment[ozon_delivery_address]'] || 'Адрес не указан'
      );
      const deliveryPrice = Number(
        payload.ozon_delivery_price || payload['payment[ozon_delivery_price]'] || 0
      );

      // Товары из Tilda (могут приходить в корне products или в payment.products)
      const rawProducts: TildaWebhookProduct[] =
        payload.payment?.products || payload.products || [];

      const parsedItems = rawProducts.map((p) => ({
        name: p.name || 'Товар',
        quantity: Number(p.quantity) || 1,
        price: Number(p.price) || 0,
        sku: p.sku || p.externalid,
        offerId: String(p.externalid || p.sku || p.name),
        weightGrams: Number(p.weight) || 500,
      }));

      const cartTotal = parsedItems.reduce(
        (sum, it) => sum + it.price * it.quantity,
        0
      );

      // 4. Валидация наличия обязательных данных ПВЗ
      if (!pvzId) {
        throw new Error('В вебхуке отсутствует ID пункта выдачи (ozon_pvz_id)');
      }

      // 5. Загрузка Ozon провайдера для сайта
      const { provider } = await ozonServiceManager.getProviderForSite({ siteId });

      // 6. Регистрация заказа в OzonLogistics
      const ozonResult = await provider.createOrder({
        siteToken: '',
        tildaTranId: tranId,
        tildaFormId: payload.formid,
        pvzId,
        pvzAddress,
        customerName,
        customerPhone,
        customerEmail,
        deliveryPrice,
        cartTotal,
        items: parsedItems,
      });

      const orderStatus = ozonResult.success ? 'CREATED_IN_OZON' : 'ERROR';

      // 7. Сохранение заказа в базу данных
      const [savedOrder] = await db
        .insert(schema.orders)
        .values({
          siteId,
          tildaTranId: tranId,
          tildaFormId: payload.formid,
          ozonOrderId: ozonResult.ozonOrderId,
          ozonPostingNumber: ozonResult.postingNumber,
          status: orderStatus,
          pvzId,
          pvzAddress,
          customerName,
          customerPhone,
          customerEmail,
          deliveryPrice: String(deliveryPrice),
          cartTotal: String(cartTotal),
          items: parsedItems,
          errorMessage: ozonResult.errorMessage,
          lastSyncedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [schema.orders.siteId, schema.orders.tildaTranId],
          set: {
            status: orderStatus,
            ozonOrderId: ozonResult.ozonOrderId,
            ozonPostingNumber: ozonResult.postingNumber,
            errorMessage: ozonResult.errorMessage,
            updatedAt: new Date(),
          },
        })
        .returning();

      // 8. Обновление статуса лога
      await db
        .update(schema.webhookLogs)
        .set({
          status: ozonResult.success ? 'SUCCESS' : 'ERROR',
          responseBody: JSON.stringify(ozonResult),
          errorDetails: ozonResult.errorMessage,
        })
        .where(eq(schema.webhookLogs.id, logEntry!.id));

      return {
        success: ozonResult.success,
        orderId: savedOrder?.id,
        message: ozonResult.success
          ? `Заказ успешно создан в Ozon (Отправление: ${ozonResult.postingNumber})`
          : `Ошибка создания в Ozon: ${ozonResult.errorMessage}`,
      };
    } catch (err: any) {
      await db
        .update(schema.webhookLogs)
        .set({
          status: 'ERROR',
          errorDetails: err.message,
        })
        .where(eq(schema.webhookLogs.id, logEntry!.id));

      throw err;
    }
  }
}

export const orderProcessor = new OrderProcessor();
