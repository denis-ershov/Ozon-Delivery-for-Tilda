/**
 * State machine жизненного цикла доставки Ozon.
 * @see docs/STATE_MACHINE.md
 */
export type DeliveryState = 'idle' | 'needRecalculate' | 'calculating' | 'ready' | 'pvzSelecting' | 'pvzSelected' | 'orderReady' | 'submitting' | 'error' | 'offline';
export interface CartItem {
    sku?: number | string;
    offerId?: string;
    name: string;
    quantity: number;
    price: number;
    weightGrams?: number;
}
export interface SelectedPvzPoint {
    id: string | number;
    address: string;
    lat?: number;
    lng?: number;
    price: number;
    minDeliveryDays?: number;
    maxDeliveryDays?: number;
}
export interface DeliveryContext {
    city: string;
    phone: string;
    items: CartItem[];
    selectedPvz: SelectedPvzPoint | null;
    calculatedPrice: number | null;
    checkoutExpiresAt: number | null;
    checkoutSessionId: string | null;
    errorMessage: string | null;
    errorCode: string | null;
    isRetryable: boolean;
    fallbackMode: 'block' | 'deferred' | 'fixed' | 'manual';
    fixedDeliveryPrice: number;
}
export type StateChangeSubscriber = (fromState: DeliveryState, toState: DeliveryState, context: Readonly<DeliveryContext>) => void;
export interface StateMachineOptions {
    initialCity?: string;
    fallbackMode?: 'block' | 'deferred' | 'fixed' | 'manual';
    fixedDeliveryPrice?: number;
}
export declare class DeliveryStateMachine {
    private currentState;
    private context;
    private subscribers;
    constructor(options?: StateMachineOptions);
    getState(): DeliveryState;
    getContext(): Readonly<DeliveryContext>;
    subscribe(fn: StateChangeSubscriber): () => void;
    private transition;
    /**
     * Обновление состава корзины.
     * Всегда инвалидирует предыдущий расчет доставки.
     */
    updateCart(items: CartItem[]): void;
    /**
     * Обновление номера телефона покупателя.
     */
    updatePhone(phone: string): void;
    /**
     * Обновление выбранного города.
     */
    updateCity(city: string): void;
    /**
     * Старт расчета checkout.
     */
    startCalculating(): boolean;
    /**
     * Успешный расчет checkout.
     */
    checkoutSuccess(params: {
        price: number;
        sessionId?: string;
        ttlSeconds?: number;
    }): boolean;
    /**
     * Ошибка расчета доставки.
     */
    checkoutFailed(params: {
        code: string;
        message: string;
        retryable?: boolean;
        isOffline?: boolean;
    }): boolean;
    /**
     * Открытие окна/шторки выбора ПВЗ.
     */
    openPvzPicker(): boolean;
    /**
     * Выбор пункта выдачи заказов.
     */
    selectPvz(pvz: SelectedPvzPoint): boolean;
    /**
     * Проверка готовности к отправке заказа.
     */
    markOrderReady(): boolean;
    /**
     * Начало отправки формы заказа в Tilda / Gateway.
     */
    startSubmitting(): boolean;
    /**
     * Проверка истечения TTL сессии checkout.
     */
    isCheckoutExpired(): boolean;
    /**
     * Сброс в исходное состояние.
     */
    reset(): void;
}
//# sourceMappingURL=state-machine.d.ts.map