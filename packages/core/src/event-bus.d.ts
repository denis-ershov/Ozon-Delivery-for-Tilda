/**
 * Строго типизированный Event Bus ядра доставки.
 * @see docs/EVENTS.md
 */
import type { DeliveryState, DeliveryContext, CartItem, SelectedPvzPoint } from './state-machine.js';
import type { WidgetConfig } from './config.js';
export interface DeliveryEventMap {
    'delivery:init': {
        config: WidgetConfig;
    };
    'delivery:cityChanged': {
        city: string;
    };
    'delivery:phoneChanged': {
        phone: string;
    };
    'delivery:cartChanged': {
        items: CartItem[];
    };
    'delivery:checkoutStarted': {
        phone: string;
        items: CartItem[];
    };
    'delivery:checkoutCalculated': {
        price: number;
        sessionId?: string;
    };
    'delivery:checkoutInvalidated': {
        reason: string;
    };
    'delivery:pvzOpened': {
        city: string;
    };
    'delivery:pvzClosed': void;
    'delivery:pvzSelected': {
        point: SelectedPvzPoint;
        price: number;
    };
    'delivery:priceChanged': {
        price: number;
        formattedPrice: string;
    };
    'delivery:stateChanged': {
        from: DeliveryState;
        to: DeliveryState;
        context: Readonly<DeliveryContext>;
    };
    'delivery:error': {
        code: string;
        message: string;
        retryable: boolean;
    };
    'delivery:offline': {
        mode: string;
        fallbackPrice: number;
    };
    'delivery:telemetry': {
        eventName: string;
        timestamp: number;
        payload?: Record<string, unknown>;
    };
}
export type EventKey<T> = Extract<keyof T, string>;
export type EventReceiver<T> = (data: T) => void;
export declare class TypedEventBus<TMap extends Record<string, any> = DeliveryEventMap> {
    private listeners;
    /**
     * Подписка на событие. Возвращает функцию отписки.
     */
    on<K extends EventKey<TMap>>(event: K, receiver: EventReceiver<TMap[K]>): () => void;
    /**
     * Однократная подписка на событие.
     */
    once<K extends EventKey<TMap>>(event: K, receiver: EventReceiver<TMap[K]>): () => void;
    /**
     * Эмиссия события всем подписчикам.
     */
    emit<K extends EventKey<TMap>>(...args: TMap[K] extends void ? [event: K] : [event: K, data: TMap[K]]): void;
    /**
     * Очистить всех подписчиков или слушателей конкретного события.
     */
    clear(event?: EventKey<TMap>): void;
}
//# sourceMappingURL=event-bus.d.ts.map