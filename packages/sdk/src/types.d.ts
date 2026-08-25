/**
 * Доменные DTO и типы данных SDK Ozon Доставки.
 * @see docs/SDK_ARCHITECTURE.md
 */
export interface DeliveryCheckParams {
    phone: string;
}
export interface DeliveryCheckResult {
    isPossible: boolean;
    reason?: string;
}
export interface DeliveryPointsParams {
    city: string;
}
export interface DeliveryPoint {
    id: string | number;
    name: string;
    address: string;
    lat: number;
    lng: number;
    type: 'pvz' | 'postamat' | 'courier';
    workingHours: string;
    hasCardPayment: boolean;
    hasCashPayment: boolean;
    minDeliveryDays?: number;
    maxDeliveryDays?: number;
    price?: number;
    phone?: string;
    instruction?: string;
}
export interface DeliveryCheckoutItem {
    sku?: string | number;
    offerId?: string;
    name: string;
    quantity: number;
    price: number;
    weightGrams?: number;
}
export interface DeliveryCheckoutParams {
    phone: string;
    city: string;
    items: DeliveryCheckoutItem[];
    mapPointId?: string | number;
}
export interface DeliverySplit {
    splitId: string;
    deliverySchema: string;
    price: number;
    dateFrom?: string;
    dateTo?: string;
}
export interface DeliveryCheckoutResult {
    sessionId: string;
    price: number;
    ttlSeconds: number;
    splits: DeliverySplit[];
}
export interface CreateOrderBuyer {
    name: string;
    phone: string;
    email?: string;
}
export interface CreateOrderParams {
    siteToken: string;
    tildaTranId: string;
    tildaFormId?: string;
    pvzId: string | number;
    pvzAddress: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    deliveryPrice: number;
    cartTotal: number;
    items: DeliveryCheckoutItem[];
}
export interface CreateOrderResult {
    success: boolean;
    ozonOrderId?: string;
    postingNumber?: string;
    status: string;
    errorMessage?: string;
}
//# sourceMappingURL=types.d.ts.map