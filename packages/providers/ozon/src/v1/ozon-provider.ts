/**
 * Полная реализация OzonLogistics v1 провайдера для Ozon Seller API.
 * Соответствует официальной спецификации в docs/api-reference/ozon/*
 * @see docs/OZON_API_ARCHITECTURE.md
 */

import type {
  DeliveryProvider,
  DeliveryCheckParams,
  DeliveryCheckResult,
  DeliveryPointsParams,
  DeliveryPoint,
  PointDetail,
  DeliveryMapParams,
  DeliveryCheckoutParams,
  DeliveryCheckoutResult,
  CreateOrderParams,
  CreateOrderResult,
  CancelReason,
  OrderCancelCheckResult,
  OrderCancelResult,
  PostingMarksResult,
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
   * Проверка подключения и активности Ozon Доставки (/v1/seller/ozon-logistics/info).
   */
  public async checkConnection(): Promise<{ success: boolean; message?: string }> {
    try {
      await this.request<{ is_connected?: boolean; result?: any }>(
        '/v1/seller/ozon-logistics/info',
        {}
      );
      return { success: true, message: 'Подключение к OzonLogistics успешно' };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  }

  /**
   * Проверка доступности доставки по номеру телефона (/v1/delivery/check).
   */
  public async checkDelivery(params: DeliveryCheckParams): Promise<DeliveryCheckResult> {
    try {
      const cleanPhone = params.phone.replace(/[^\d+]/g, '');
      const data = await this.request<{ result?: { is_possible?: boolean; available?: boolean } }>(
        '/v1/delivery/check',
        { phone: cleanPhone }
      );
      const isOk = data.result?.available ?? data.result?.is_possible ?? true;
      return { isPossible: isOk };
    } catch (err: any) {
      return { isPossible: true, reason: err.message };
    }
  }

  /**
   * Получение списка ПВЗ для указанного города (/v1/delivery/point/list).
   */
  public async getPoints(params: DeliveryPointsParams): Promise<DeliveryPoint[]> {
    try {
      const data = await this.request<{
        result?: {
          points?: Array<{
            id: number | string;
            name: string;
            address: string;
            location?: { lat: number; lng: number };
            coordinates?: { latitude: number; longitude: number };
            type?: string;
            working_hours?: string;
            card_payment?: boolean;
            cash_payment?: boolean;
            has_fitting_room?: boolean;
            min_delivery_days?: number;
            max_delivery_days?: number;
            price?: number;
          }>;
        };
      }>('/v1/delivery/point/list', {
        city: params.city,
        filter: {
          has_fitting_room: params.hasFittingRoom,
          is_postamat: params.isPostamat,
        },
      });

      const points = data.result?.points || [];
      return points.map((p) => {
        const lat = p.coordinates?.latitude ?? p.location?.lat ?? 0;
        const lng = p.coordinates?.longitude ?? p.location?.lng ?? 0;
        const isPostamat = p.type?.toLowerCase().includes('postamat') || false;

        return {
          id: p.id,
          name: p.name || `ПВЗ Ozon #${p.id}`,
          address: p.address,
          lat,
          lng,
          type: isPostamat ? 'postamat' : 'pvz',
          workingHours: p.working_hours || '09:00 - 21:00',
          hasFittingRoom: p.has_fitting_room ?? !isPostamat,
          hasCardPayment: p.card_payment ?? true,
          hasCashPayment: p.cash_payment ?? false,
          minDeliveryDays: p.min_delivery_days,
          maxDeliveryDays: p.max_delivery_days,
          price: p.price,
        };
      });
    } catch (err) {
      console.error('[OzonProviderV1] getPoints error:', err);
      return [];
    }
  }

  /**
   * Получение детальной информации о точке самовывоза (/v1/delivery/point/info).
   */
  public async getPointInfo(pointId: string | number): Promise<PointDetail | null> {
    try {
      const data = await this.request<{
        result?: {
          id: number | string;
          name: string;
          address: string;
          how_to_get?: string;
          phones?: string[];
          schedule?: Record<string, string>;
          photos?: string[];
          type?: string;
          has_fitting_room?: boolean;
          max_dimensions?: any;
          coordinates?: { latitude: number; longitude: number };
        };
      }>('/v1/delivery/point/info', {
        point_id: Number(pointId),
      });

      const res = data.result;
      if (!res) return null;

      return {
        id: res.id,
        name: res.name,
        address: res.address,
        lat: res.coordinates?.latitude ?? 0,
        lng: res.coordinates?.longitude ?? 0,
        type: res.type?.toLowerCase().includes('postamat') ? 'postamat' : 'pvz',
        howToGet: res.how_to_get,
        phones: res.phones,
        schedule: res.schedule,
        photos: res.photos,
        hasFittingRoom: res.has_fitting_room,
        maxDimensions: res.max_dimensions,
      };
    } catch (err) {
      console.error('[OzonProviderV1] getPointInfo error:', err);
      return null;
    }
  }

  /**
   * Отрисовка точек на карте в видимой гео-области (/v1/delivery/map).
   */
  public async getMapPoints(params: DeliveryMapParams): Promise<DeliveryPoint[]> {
    try {
      const data = await this.request<{
        result?: {
          points?: Array<{
            id: string | number;
            name?: string;
            latitude: number;
            longitude: number;
            type?: string;
            has_fitting_room?: boolean;
          }>;
        };
      }>('/v1/delivery/map', {
        top_left: params.topLeft,
        bottom_right: params.bottomRight,
        zoom: params.zoom || 12,
        filter: params.filter,
      });

      const rawPoints = data.result?.points || [];
      return rawPoints.map((p) => ({
        id: p.id,
        name: p.name || `ПВЗ #${p.id}`,
        address: '',
        lat: p.latitude,
        lng: p.longitude,
        type: p.type?.toLowerCase().includes('postamat') ? 'postamat' : 'pvz',
        hasFittingRoom: p.has_fitting_room ?? true,
      }));
    } catch (err) {
      console.error('[OzonProviderV1] getMapPoints error:', err);
      return [];
    }
  }

  /**
   * Расчет вариантов checkout и стоимости (/v2/delivery/checkout).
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
        delivery_price?: string | number;
        price?: number;
        ttl_seconds?: number;
        splits?: Array<{
          id: string;
          delivery_schema: string;
          price: number;
        }>;
      };
    }>('/v2/delivery/checkout', payload);

    const res = data.result;
    const priceNum = Number(res?.delivery_price ?? res?.price ?? 350);

    return {
      sessionId: res?.session_id || 'ses_' + Date.now(),
      price: isNaN(priceNum) ? 350 : priceNum,
      ttlSeconds: res?.ttl_seconds ?? 900,
      splits: (res?.splits || []).map((s) => ({
        splitId: s.id,
        deliverySchema: s.delivery_schema,
        price: s.price,
      })),
    };
  }

  /**
   * Создание отправления/заказа в Ozon (/v2/order/create).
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
          ozon_order_id?: string;
          posting_number: string;
          status: string;
        };
      }>('/v2/order/create', payload);

      return {
        success: true,
        ozonOrderId: data.result?.ozon_order_id || data.result?.order_id,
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
   * Получение актуального статуса отправления и истории перемещений (/v1/delivery/order/info).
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

  /**
   * Получение справочника причин отмены (/v1/cancel-reason/list).
   */
  public async getCancelReasons(): Promise<CancelReason[]> {
    try {
      const data = await this.request<{
        result?: Array<{
          id: number;
          title: string;
          type_id?: number;
          description?: string;
        }>;
      }>('/v1/cancel-reason/list', {});

      return (data.result || []).map((r) => ({
        id: r.id,
        title: r.title,
        typeId: r.type_id,
        description: r.description,
      }));
    } catch (err) {
      console.error('[OzonProviderV1] getCancelReasons error:', err);
      return [];
    }
  }

  /**
   * Проверка возможности отмены заказа (/v1/order/cancel/check).
   */
  public async checkOrderCancel(orderId: string | number): Promise<OrderCancelCheckResult> {
    const data = await this.request<{
      result?: {
        can_cancel: boolean;
        order_id: string | number;
        current_status?: string;
        reason?: string;
      };
    }>('/v1/order/cancel/check', { order_id: Number(orderId) || orderId });

    return {
      canCancel: data.result?.can_cancel ?? true,
      orderId: data.result?.order_id || orderId,
      currentStatus: data.result?.current_status,
      reason: data.result?.reason,
    };
  }

  /**
   * Отмена заказа целиком (/v1/order/cancel).
   */
  public async cancelOrder(
    orderId: string | number,
    reasonId: number,
    comment?: string
  ): Promise<OrderCancelResult> {
    const data = await this.request<{
      result?: {
        operation_id: string;
        status: string;
      };
    }>('/v1/order/cancel', {
      order_id: Number(orderId) || orderId,
      cancel_reason_id: reasonId,
      cancel_reason_message: comment,
    });

    return {
      operationId: data.result?.operation_id || 'op_' + Date.now(),
      status: data.result?.status || 'PROCESSING',
    };
  }

  /**
   * Отмена конкретного отправления (/v1/posting/cancel).
   */
  public async cancelPosting(
    postingNumber: string,
    reasonId: number,
    comment?: string
  ): Promise<OrderCancelResult> {
    const data = await this.request<{
      result?: {
        operation_id: string;
        status: string;
      };
    }>('/v1/posting/cancel', {
      posting_number: postingNumber,
      cancel_reason_id: reasonId,
      cancel_reason_message: comment,
    });

    return {
      operationId: data.result?.operation_id || 'op_' + Date.now(),
      status: data.result?.status || 'PROCESSING',
    };
  }

  /**
   * Получение маркировок экземпляров («Честный ЗНАК») (/v1/posting/marks).
   */
  public async getPostingMarks(postingNumber: string): Promise<PostingMarksResult> {
    const data = await this.request<{
      result?: {
        posting_number: string;
        items?: Array<{
          product_id: number;
          sku?: number;
          name?: string;
          marks?: Array<{ mark: string; type: string }>;
        }>;
      };
    }>('/v1/posting/marks', { posting_number: postingNumber });

    return {
      postingNumber: data.result?.posting_number || postingNumber,
      items: (data.result?.items || []).map((it) => ({
        productId: it.product_id,
        sku: it.sku,
        name: it.name,
        marks: it.marks || [],
      })),
    };
  }
}
