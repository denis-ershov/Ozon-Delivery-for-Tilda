/**
 * Интерфейс абстрактного провайдера доставки.
 * @see docs/OZON_API_ARCHITECTURE.md
 */

import type {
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
} from './types.js';

export interface DeliveryProvider {
  /** Проверка доступности доставки по номеру телефона */
  checkDelivery(params: DeliveryCheckParams): Promise<DeliveryCheckResult>;

  /** Получение списка ПВЗ для города */
  getPoints(params: DeliveryPointsParams): Promise<DeliveryPoint[]>;

  /** Получение детальной информации о ПВЗ */
  getPointInfo?(pointId: string | number): Promise<PointDetail | null>;

  /** Отрисовка точек на карте */
  getMapPoints?(params: DeliveryMapParams): Promise<DeliveryPoint[]>;

  /** Расчет вариантов доставки и стоимости */
  calculateCheckout(params: DeliveryCheckoutParams): Promise<DeliveryCheckoutResult>;

  /** Регистрация заказа */
  createOrder(params: CreateOrderParams): Promise<CreateOrderResult>;

  /** Получение справочника причин отмены */
  getCancelReasons?(): Promise<CancelReason[]>;

  /** Проверка возможности отмены заказа */
  checkOrderCancel?(orderId: string | number): Promise<OrderCancelCheckResult>;

  /** Отмена заказа целиком */
  cancelOrder?(orderId: string | number, reasonId: number, comment?: string): Promise<OrderCancelResult>;

  /** Отмена отправления */
  cancelPosting?(postingNumber: string, reasonId: number, comment?: string): Promise<OrderCancelResult>;

  /** Получение кодов маркировки («Честный ЗНАК») */
  getPostingMarks?(postingNumber: string): Promise<PostingMarksResult>;
}
