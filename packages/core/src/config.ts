/** WidgetConfig типы. @see docs/CONFIGURATION.md */

export interface WidgetConfig {
  theme: 'light' | 'dark' | 'auto';
  language: 'ru' | 'en';
  currency: 'RUB';
  defaultCity?: string;
  autoDetectCity: boolean;
  showMap: boolean;
  showCourier: boolean;
  showPickup: boolean;
  mapProvider: 'yandex' | 'none';
  fallbackMode: 'block' | 'deferred' | 'fixed' | 'manual';
  fixedDeliveryPrice?: number;
  debug: boolean;
  telemetryEnabled: boolean;
}
