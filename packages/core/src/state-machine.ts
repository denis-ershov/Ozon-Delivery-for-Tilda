/**
 * State machine жизненного цикла доставки Ozon.
 * @see docs/STATE_MACHINE.md
 */

export type DeliveryState =
  | 'idle'
  | 'needRecalculate'
  | 'calculating'
  | 'ready'
  | 'pvzSelecting'
  | 'pvzSelected'
  | 'orderReady'
  | 'submitting'
  | 'error'
  | 'offline';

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

export type StateChangeSubscriber = (
  fromState: DeliveryState,
  toState: DeliveryState,
  context: Readonly<DeliveryContext>
) => void;

export interface StateMachineOptions {
  initialCity?: string;
  fallbackMode?: 'block' | 'deferred' | 'fixed' | 'manual';
  fixedDeliveryPrice?: number;
}

export class DeliveryStateMachine {
  private currentState: DeliveryState = 'idle';
  private context: DeliveryContext;
  private subscribers: Set<StateChangeSubscriber> = new Set();

  constructor(options: StateMachineOptions = {}) {
    this.context = {
      city: options.initialCity || 'Москва',
      phone: '',
      items: [],
      selectedPvz: null,
      calculatedPrice: null,
      checkoutExpiresAt: null,
      checkoutSessionId: null,
      errorMessage: null,
      errorCode: null,
      isRetryable: false,
      fallbackMode: options.fallbackMode || 'fixed',
      fixedDeliveryPrice: options.fixedDeliveryPrice ?? 350,
    };
  }

  public getState(): DeliveryState {
    return this.currentState;
  }

  public getContext(): Readonly<DeliveryContext> {
    return { ...this.context };
  }

  public subscribe(fn: StateChangeSubscriber): () => void {
    this.subscribers.add(fn);
    return () => {
      this.subscribers.delete(fn);
    };
  }

  private transition(nextState: DeliveryState): boolean {
    const prevState = this.currentState;
    if (prevState === nextState) {
      return false;
    }

    this.currentState = nextState;
    const frozenContext = Object.freeze({ ...this.context });
    for (const subscriber of this.subscribers) {
      try {
        subscriber(prevState, nextState, frozenContext);
      } catch (err) {
        console.error('[DeliveryStateMachine] Subscriber error:', err);
      }
    }
    return true;
  }

  /**
   * Обновление состава корзины.
   * Всегда инвалидирует предыдущий расчет доставки.
   */
  public updateCart(items: CartItem[]): void {
    this.context.items = [...items];
    this.context.calculatedPrice = null;
    this.context.checkoutExpiresAt = null;
    this.context.checkoutSessionId = null;

    if (this.currentState !== 'offline' && this.currentState !== 'submitting') {
      this.transition('needRecalculate');
    }
  }

  /**
   * Обновление номера телефона покупателя.
   */
  public updatePhone(phone: string): void {
    const cleanPhone = phone.replace(/[^\d+]/g, '');
    if (this.context.phone !== cleanPhone) {
      this.context.phone = cleanPhone;
      this.context.calculatedPrice = null;
      this.context.checkoutExpiresAt = null;

      if (this.currentState !== 'offline' && this.currentState !== 'submitting') {
        this.transition('needRecalculate');
      }
    }
  }

  /**
   * Обновление выбранного города.
   */
  public updateCity(city: string): void {
    const trimmedCity = city.trim();
    if (this.context.city !== trimmedCity) {
      this.context.city = trimmedCity;
      this.context.selectedPvz = null;
      this.context.calculatedPrice = null;
      this.context.checkoutExpiresAt = null;

      if (this.currentState !== 'offline' && this.currentState !== 'submitting') {
        this.transition('needRecalculate');
      }
    }
  }

  /**
   * Старт расчета checkout.
   */
  public startCalculating(): boolean {
    if (this.currentState === 'submitting') {
      return false;
    }
    this.context.errorMessage = null;
    this.context.errorCode = null;
    return this.transition('calculating');
  }

  /**
   * Успешный расчет checkout.
   */
  public checkoutSuccess(params: {
    price: number;
    sessionId?: string;
    ttlSeconds?: number;
  }): boolean {
    this.context.calculatedPrice = params.price;
    this.context.checkoutSessionId = params.sessionId || null;
    this.context.checkoutExpiresAt = params.ttlSeconds
      ? Date.now() + params.ttlSeconds * 1000
      : Date.now() + 15 * 60 * 1000; // По умолчанию 15 минут

    if (this.context.selectedPvz) {
      return this.transition('pvzSelected');
    }
    return this.transition('ready');
  }

  /**
   * Ошибка расчета доставки.
   */
  public checkoutFailed(params: {
    code: string;
    message: string;
    retryable?: boolean;
    isOffline?: boolean;
  }): boolean {
    this.context.errorCode = params.code;
    this.context.errorMessage = params.message;
    this.context.isRetryable = params.retryable ?? true;

    if (params.isOffline) {
      if (this.context.fallbackMode === 'fixed') {
        this.context.calculatedPrice = this.context.fixedDeliveryPrice;
      }
      return this.transition('offline');
    }

    return this.transition('error');
  }

  /**
   * Открытие окна/шторки выбора ПВЗ.
   */
  public openPvzPicker(): boolean {
    if (this.currentState === 'submitting') {
      return false;
    }
    return this.transition('pvzSelecting');
  }

  /**
   * Выбор пункта выдачи заказов.
   */
  public selectPvz(pvz: SelectedPvzPoint): boolean {
    this.context.selectedPvz = { ...pvz };
    if (pvz.price !== undefined && pvz.price !== null) {
      this.context.calculatedPrice = pvz.price;
    }

    if (this.isCheckoutExpired()) {
      return this.transition('needRecalculate');
    }

    return this.transition('pvzSelected');
  }

  /**
   * Проверка готовности к отправке заказа.
   */
  public markOrderReady(): boolean {
    if (!this.context.selectedPvz) {
      return false;
    }
    if (this.isCheckoutExpired()) {
      this.transition('needRecalculate');
      return false;
    }
    return this.transition('orderReady');
  }

  /**
   * Начало отправки формы заказа в Tilda / Gateway.
   */
  public startSubmitting(): boolean {
    if (!this.context.selectedPvz && this.context.fallbackMode !== 'deferred') {
      return false;
    }
    return this.transition('submitting');
  }

  /**
   * Проверка истечения TTL сессии checkout.
   */
  public isCheckoutExpired(): boolean {
    if (!this.context.checkoutExpiresAt) {
      return false;
    }
    return Date.now() > this.context.checkoutExpiresAt;
  }

  /**
   * Сброс в исходное состояние.
   */
  public reset(): void {
    this.context.selectedPvz = null;
    this.context.calculatedPrice = null;
    this.context.checkoutExpiresAt = null;
    this.context.checkoutSessionId = null;
    this.context.errorMessage = null;
    this.context.errorCode = null;
    this.transition('idle');
  }
}
