/**
 * State machine жизненного цикла доставки Ozon.
 * @see docs/STATE_MACHINE.md
 */
export class DeliveryStateMachine {
    currentState = 'idle';
    context;
    subscribers = new Set();
    constructor(options = {}) {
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
    getState() {
        return this.currentState;
    }
    getContext() {
        return { ...this.context };
    }
    subscribe(fn) {
        this.subscribers.add(fn);
        return () => {
            this.subscribers.delete(fn);
        };
    }
    transition(nextState) {
        const prevState = this.currentState;
        if (prevState === nextState) {
            return false;
        }
        this.currentState = nextState;
        const frozenContext = Object.freeze({ ...this.context });
        for (const subscriber of this.subscribers) {
            try {
                subscriber(prevState, nextState, frozenContext);
            }
            catch (err) {
                console.error('[DeliveryStateMachine] Subscriber error:', err);
            }
        }
        return true;
    }
    /**
     * Обновление состава корзины.
     * Всегда инвалидирует предыдущий расчет доставки.
     */
    updateCart(items) {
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
    updatePhone(phone) {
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
    updateCity(city) {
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
    startCalculating() {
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
    checkoutSuccess(params) {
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
    checkoutFailed(params) {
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
    openPvzPicker() {
        if (this.currentState === 'submitting') {
            return false;
        }
        return this.transition('pvzSelecting');
    }
    /**
     * Выбор пункта выдачи заказов.
     */
    selectPvz(pvz) {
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
    markOrderReady() {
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
    startSubmitting() {
        if (!this.context.selectedPvz && this.context.fallbackMode !== 'deferred') {
            return false;
        }
        return this.transition('submitting');
    }
    /**
     * Проверка истечения TTL сессии checkout.
     */
    isCheckoutExpired() {
        if (!this.context.checkoutExpiresAt) {
            return false;
        }
        return Date.now() > this.context.checkoutExpiresAt;
    }
    /**
     * Сброс в исходное состояние.
     */
    reset() {
        this.context.selectedPvz = null;
        this.context.calculatedPrice = null;
        this.context.checkoutExpiresAt = null;
        this.context.checkoutSessionId = null;
        this.context.errorMessage = null;
        this.context.errorCode = null;
        this.transition('idle');
    }
}
//# sourceMappingURL=state-machine.js.map