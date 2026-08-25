/**
 * Реализация OzonLogistics v1 провайдера для Ozon Seller API.
 * @see docs/OZON_API_ARCHITECTURE.md
 */

import type {
  DeliveryProvider,
  DeliveryCheckParams,
  DeliveryCheckResult,
  DeliveryPointsParams,
  DeliveryPoint,
  DeliveryCheckoutParams,
  DeliveryCheckoutResult,
  CreateOrderParams,
  CreateOrderResult,
} from '@ozon-tilda/sdk';

export interface OzonProviderCredentials {
  clientId: string;
  apiKey: string;
  baseUrl?: string;
}

export interface OzonOrderInfoResult {
  orderId: string;
  postingNumber: string;
  status: string;
  statusDescription: string;
  trackingHistory: Array<{
    status: string;
    description: string;
    timestamp: string;
  }>;
}

export class OzonProviderV1 implements DeliveryProvider {
  private clientId: string;
  private apiKey: string;
  private baseUrl: string;

  constructor(credentials: OzonProviderCredentials) {
    this.clientId = credentials.clientId;
    this.apiKey = credentials.apiKey;
    this.baseUrl = (credentials.baseUrl || 'https://api-seller.ozon.ru').replace(/\/+$/, '');
  }

  /**
   * Выполнение HTTP-запроса к Ozon API с повторами при 429 / 5xx.
   */
  private async request<T>(
    endpoint: string,
    body: Record<string, any> = {},
    retries = 3
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    let attempt = 0;
    let delayMs = 500;

    while (attempt <= retries) {
      attempt++;
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Client-Id': this.clientId,
            'Api-Key': this.apiKey,
          },
          body: JSON.stringify(body),
        });

        if (response.status === 429 || (response.status >= 500 && response.status < 600)) {
          if (attempt <= retries) {
            const jitter = Math.floor(Math.random() * 200);
            await new Promise((resolve) => setTimeout(resolve, delayMs + jitter));
            delayMs *= 2;
            continue;
          }
        }

        if (!response.ok) {
          let errBody: any = {};
          try {
            errBody = await response.json();
          } catch {
            // noop
          }
          const msg = errBody.message || errBody.error?.message || response.statusText;
          throw new Error(`Ozon API Error [HTTP ${response.status}]: ${msg}`);
        }

        return (await response.json()) as T;
      } catch (err: any) {
        if (attempt > retries) {
          throw err;
        }
        const jitter = Math.floor(Math.random() * 200);
        await new Promise((resolve) => setTimeout(resolve, delayMs + jitter));
        delayMs *= 2;
      }
    }

    throw new Error(`Ozon API request failed after ${retries} retries.`);
  }

  /**
   * Проверка подключения и активности Ozon Доставки.
   */
  public async checkConnection(): Promise<{ success: boolean; message?: string }> {
    try {
      const result = await this.request<{ is_connected?: boolean; result?: any }>(
        '/v1/seller/ozon-logistics/info',
        {}
      );
      return { success: true, message: 'Подключение к OzonLogistics успешно' };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  }

  /**
   * Проверка доступности доставки по номеру телефона.
   */
  public async checkDelivery(params: DeliveryCheckParams): Promise<DeliveryCheckResult> {
    try {
      const cleanPhone = params.phone.replace(/[^\d+]/g, '');
      const data = await this.request<{ result?: { is_possible?: boolean } }>(
        '/v1/delivery/check',
        { phone: cleanPhone }
      );
      return {
        isPossible: data.result?.is_possible ?? true,
      };
    } catch (err: any) {
      // Fallback на true, чтобы не блокировать процесс при некритичном сбое валидации
      return { isPossible: true, reason: err.message };
    }
  }

  /**
   * Получение списка ПВЗ для указанного города.
   */
  public async getPoints(params: DeliveryPointsParams): Promise<DeliveryPoint[]> {
    try {
      const data = await this.request<{
        result?: {
          points?: Array<{
            id: number;
            name: string;
            address: string;
            location: { lat: number; lng: number };
            type: string;
            working_hours: string;
            card_payment: boolean;
            cash_payment: boolean;
            min_delivery_days?: number;
            max_delivery_days?: number;
            price?: number;
          }>;
        };
      }>('/v1/delivery/point/list', {
        city: params.city,
      });

      const points = data.result?.points || [];
      return points.map((p) => ({
        id: p.id,
        name: p.name || `ПВЗ Ozon #${p.id}`,
        address: p.address,
        lat: p.location?.lat ?? 0,
        lng: p.location?.lng ?? 0,
        type: p.type === 'postamat' ? 'postamat' : 'pvz',
        workingHours: p.working_hours || '09:00-21:00',
        hasCardPayment: p.card_payment ?? true,
        hasCashPayment: p.cash_payment ?? true,
        minDeliveryDays: p.min_delivery_days,
        maxDeliveryDays: p.max_delivery_days,
        price: p.price,
      }));
    } catch (err) {
      console.error('[OzonProviderV1] getPoints error:', err);
      return [];
    }
  }

  /**
   * Расчет вариантов checkout и стоимости.
   */
  public async calculateCheckout(
    params: DeliveryCheckoutParams
  ): Promise<DeliveryCheckoutResult> {
    const payload = {
      phone: params.phone,
      city: params.city,
      map_point_id: params.mapPointId ? Number(params.mapPointId) : undefined,
      packages: [
        {
          items: params.items.map((it) => ({
            sku: Number(it.sku) || undefined,
            offer_id: it.offerId || String(it.sku || it.name),
            name: it.name,
            quantity: it.quantity,
            price: String(it.price),
            weight: it.weightGrams ?? 500,
          })),
        },
      ],
    };

    const data = await this.request<{
      result?: {
        session_id: string;
        price: number;
        ttl_seconds?: number;
        splits?: Array<{
          id: string;
          delivery_schema: string;
          price: number;
        }>;
      };
    }>('/v2/delivery/checkout', payload);

    const res = data.result;
    return {
      sessionId: res?.session_id || 'ses_' + Date.now(),
      price: res?.price ?? 350,
      ttlSeconds: res?.ttl_seconds ?? 900,
      splits: (res?.splits || []).map((s) => ({
        splitId: s.id,
        deliverySchema: s.delivery_schema,
        price: s.price,
      })),
    };
  }

  /**
   * Создание отправления/заказа в OzonLogistics.
   */
  public async createOrder(params: CreateOrderParams): Promise<CreateOrderResult> {
    try {
      const payload = {
        external_order_id: params.tildaTranId,
        buyer: {
          name: params.customerName,
          phone: params.customerPhone,
          email: params.customerEmail,
        },
        delivery: {
          map_point_id: Number(params.pvzId),
          price: String(params.deliveryPrice),
        },
        packages: [
          {
            items: params.items.map((it) => ({
              sku: Number(it.sku) || undefined,
              offer_id: it.offerId || String(it.sku || it.name),
              name: it.name,
              quantity: it.quantity,
              price: String(it.price),
            })),
          },
        ],
      };

      const data = await this.request<{
        result?: {
          order_id: string;
          posting_number: string;
          status: string;
        };
      }>('/v2/order/create', payload);

      return {
        success: true,
        ozonOrderId: data.result?.order_id,
        postingNumber: data.result?.posting_number,
        status: data.result?.status || 'CREATED',
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'ERROR',
        errorMessage: err.message,
      };
    }
  }

  /**
   * Получение актуального статуса отправления и истории перемещений.
   */
  public async getOrderInfo(postingNumber: string): Promise<OzonOrderInfoResult> {
    const data = await this.request<{
      result?: {
        order_id: string;
        posting_number: string;
        status: string;
        status_description?: string;
        tracking_history?: Array<{
          status: string;
          description: string;
          timestamp: string;
        }>;
      };
    }>('/v1/delivery/order/info', { posting_number: postingNumber });

    const res = data.result;
    return {
      orderId: res?.order_id || '',
      postingNumber: res?.posting_number || postingNumber,
      status: res?.status || 'UNKNOWN',
      statusDescription: res?.status_description || res?.status || 'В обработке',
      trackingHistory: res?.tracking_history || [],
    };
  }
}
