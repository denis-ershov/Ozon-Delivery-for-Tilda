/**
 * Конфигурация виджета Ozon Доставки.
 * @see docs/CONFIGURATION.md
 */
export const DEFAULT_WIDGET_CONFIG = {
    siteToken: '',
    gatewayUrl: 'http://localhost:3001',
    theme: 'auto',
    language: 'ru',
    currency: 'RUB',
    defaultCity: 'Москва',
    autoDetectCity: true,
    showMap: true,
    mapProvider: 'yandex',
    fallbackMode: 'fixed',
    fixedDeliveryPrice: 350,
    freeDeliveryThreshold: null,
    deliveryPriceMarkup: 0,
    debug: false,
    telemetryEnabled: true,
};
export function mergeConfig(base, serverConfig, overrides) {
    return {
        ...base,
        ...(serverConfig || {}),
        ...(overrides || {}),
    };
}
//# sourceMappingURL=config.js.map