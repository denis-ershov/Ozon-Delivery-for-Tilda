/**
 * Интерфейс абстрактного провайдера доставки.
 * @see docs/OZON_API_ARCHITECTURE.md
 */
import type { DeliveryCheckParams, DeliveryCheckResult, DeliveryPointsParams, DeliveryPoint, DeliveryCheckoutParams, DeliveryCheckoutResult, CreateOrderParams, CreateOrderResult } from './types.js';
export interface DeliveryProvider {
    /** Проверка доступности доставки по номеру телефона */
    checkDelivery(params: DeliveryCheckParams): Promise<DeliveryCheckResult>;
    /** Получение списка ПВЗ для города */
    getPoints(params: DeliveryPointsParams): Promise<DeliveryPoint[]>;
    /** Расчет вариантов доставки и стоимости */
    calculateCheckout(params: DeliveryCheckoutParams): Promise<DeliveryCheckoutResult>;
    /** Регистрация заказа */
    createOrder(params: CreateOrderParams): Promise<CreateOrderResult>;
}
//# sourceMappingURL=provider.d.ts.map