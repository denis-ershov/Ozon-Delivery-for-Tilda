/**
 * Строго типизированный Event Bus ядра доставки.
 * @see docs/EVENTS.md
 */

import type { DeliveryState, DeliveryContext, CartItem, SelectedPvzPoint } from './state-machine.js';
import type { WidgetConfig } from './config.js';

export interface DeliveryEventMap {
  'delivery:init': { config: WidgetConfig };
  'delivery:cityChanged': { city: string };
  'delivery:phoneChanged': { phone: string };
  'delivery:cartChanged': { items: CartItem[] };
  'delivery:checkoutStarted': { phone: string; items: CartItem[] };
  'delivery:checkoutCalculated': { price: number; sessionId?: string };
  'delivery:checkoutInvalidated': { reason: string };
  'delivery:pvzOpened': { city: string };
  'delivery:pvzClosed': void;
  'delivery:pvzSelected': { point: SelectedPvzPoint; price: number };
  'delivery:priceChanged': { price: number; formattedPrice: string };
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

export class TypedEventBus<TMap extends Record<string, any> = DeliveryEventMap> {
  private listeners: Map<keyof TMap, Set<EventReceiver<any>>> = new Map();

  /**
   * Подписка на событие. Возвращает функцию отписки.
   */
  public on<K extends EventKey<TMap>>(event: K, receiver: EventReceiver<TMap[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event)!;
    set.add(receiver);

    return () => {
      set.delete(receiver);
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    };
  }

  /**
   * Однократная подписка на событие.
   */
  public once<K extends EventKey<TMap>>(event: K, receiver: EventReceiver<TMap[K]>): () => void {
    const unsubscribe = this.on(event, (data) => {
      unsubscribe();
      receiver(data);
    });
    return unsubscribe;
  }

  /**
   * Эмиссия события всем подписчикам.
   */
  public emit<K extends EventKey<TMap>>(
    ...args: TMap[K] extends void ? [event: K] : [event: K, data: TMap[K]]
  ): void {
    const [event, data] = args;
    const receivers = this.listeners.get(event);
    if (!receivers || receivers.size === 0) {
      return;
    }

    // Клонируем Set для безопасной итерации при возможных отписках во время выполнения
    for (const receiver of Array.from(receivers)) {
      try {
        receiver(data);
      } catch (err) {
        console.error(`[TypedEventBus] Error in listener for event "${event}":`, err);
      }
    }
  }

  /**
   * Очистить всех подписчиков или слушателей конкретного события.
   */
  public clear(event?: EventKey<TMap>): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}
