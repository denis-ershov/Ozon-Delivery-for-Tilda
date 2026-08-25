/**
 * Конфигурация виджета Ozon Доставки.
 * @see docs/CONFIGURATION.md
 */
export interface WidgetConfig {
    /** Идентификатор сайта (публичный токен) */
    siteToken: string;
    /** Базовый URL Gateway API */
    gatewayUrl: string;
    /** Тема оформления */
    theme: 'light' | 'dark' | 'auto';
    /** Язык интерфейса */
    language: 'ru' | 'en';
    /** Валюта */
    currency: 'RUB';
    /** Город по умолчанию */
    defaultCity: string;
    /** Автоопределение города через GeoIP браузера/бэкенда */
    autoDetectCity: boolean;
    /** Отображение интерактивной карты */
    showMap: boolean;
    /** Провайдер карт (Яндекс Карты или без карты) */
    mapProvider: 'yandex' | 'none';
    /** Ключ API Яндекс.Карт (публичный) */
    yandexMapsApiKey?: string;
    /** Режим поведения при недоступности API Ozon */
    fallbackMode: 'block' | 'deferred' | 'fixed' | 'manual';
    /** Фиксированная цена доставки в fallback режиме (в рублях) */
    fixedDeliveryPrice: number;
    /** Бесплатная доставка от суммы корзины (в рублях, null если отключено) */
    freeDeliveryThreshold: number | null;
    /** Наценка на стоимость доставки Ozon (в рублях) */
    deliveryPriceMarkup: number;
    /** Включение отладочных логов в консоли браузера */
    debug: boolean;
    /** Включение анонимной телеметрии воронки */
    telemetryEnabled: boolean;
}
export declare const DEFAULT_WIDGET_CONFIG: WidgetConfig;
export declare function mergeConfig(base: WidgetConfig, serverConfig?: Partial<WidgetConfig>, overrides?: Partial<WidgetConfig>): WidgetConfig;
//# sourceMappingURL=config.d.ts.map