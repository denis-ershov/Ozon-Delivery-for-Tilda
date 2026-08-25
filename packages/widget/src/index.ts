/**
 * Точка входа клиентского виджета Ozon Delivery для блока T123 на Tilda.
 * @see docs/TILDA_INTEGRATION_ARCHITECTURE.md
 */

import {
  DeliveryStateMachine,
  TypedEventBus,
  TelemetryCollector,
  Logger,
  type WidgetConfig,
  DEFAULT_WIDGET_CONFIG,
  mergeConfig,
} from '@ozon-tilda/core';
import { GatewayClient, type DeliveryPoint } from '@ozon-tilda/sdk';
import {
  TildaCartObserver,
  TildaHiddenFieldsManager,
  TildaFormValidator,
} from '@ozon-tilda/adapter-tilda';
import { PvzModal, TildaTriggerButton } from '@ozon-tilda/ui';

export class OzonDeliveryWidget {
  private config: WidgetConfig;
  private logger: Logger;
  private eventBus: TypedEventBus;
  private fsm: DeliveryStateMachine;
  private gatewayClient: GatewayClient;
  private cartObserver: TildaCartObserver;
  private hiddenFields: TildaHiddenFieldsManager;
  private formValidator: TildaFormValidator;
  private telemetry: TelemetryCollector;
  private triggerButton: TildaTriggerButton | null = null;
  private activeModal: PvzModal | null = null;

  constructor(customConfig: Partial<WidgetConfig> = {}) {
    // 1. Поиск атрибутов тега script
    const scriptEl =
      document.querySelector('script[data-site-token]') ||
      document.currentScript as HTMLScriptElement;

    const scriptSiteToken = scriptEl?.getAttribute('data-site-token') || '';
    const scriptGatewayUrl = scriptEl?.getAttribute('data-gateway-url') || '';

    this.config = mergeConfig(DEFAULT_WIDGET_CONFIG, customConfig, {
      siteToken: scriptSiteToken || customConfig.siteToken,
      gatewayUrl: scriptGatewayUrl || customConfig.gatewayUrl,
    });

    this.logger = new Logger({ prefix: '[OzonDelivery]', level: this.config.debug ? 'debug' : 'info' });
    this.eventBus = new TypedEventBus();
    this.fsm = new DeliveryStateMachine({
      initialCity: this.config.defaultCity,
      fallbackMode: this.config.fallbackMode,
      fixedDeliveryPrice: this.config.fixedDeliveryPrice,
    });

    this.gatewayClient = new GatewayClient({
      gatewayUrl: this.config.gatewayUrl,
      siteToken: this.config.siteToken,
    });

    this.cartObserver = new TildaCartObserver();
    this.hiddenFields = new TildaHiddenFieldsManager();

    this.telemetry = new TelemetryCollector({
      siteToken: this.config.siteToken,
      gatewayUrl: this.config.gatewayUrl,
      enabled: this.config.telemetryEnabled,
      eventBus: this.eventBus,
    });

    this.formValidator = new TildaFormValidator({
      isPvzSelected: () => Boolean(this.fsm.getContext().selectedPvz),
      onValidationError: () => {
        this.openPicker();
      },
    });

    this.init();
  }

  private async init(): Promise<void> {
    this.logger.info('Инициализация виджета доставки...');

    // Загрузка настроек с бэкенда Gateway
    try {
      if (this.config.siteToken) {
        const serverConfig = await this.gatewayClient.getConfig();
        this.config = mergeConfig(this.config, serverConfig);
      }
    } catch (err) {
      this.logger.warn('Не удалось загрузить серверный конфиг, используем дефолтный:', err);
    }

    this.eventBus.emit('delivery:init', { config: this.config });

    // Слушаем изменение корзины в Tilda
    this.cartObserver.onCartChange((items) => {
      this.logger.debug('Корзина Tilda изменилась:', items);
      this.fsm.updateCart(items);
      this.eventBus.emit('delivery:cartChanged', { items });
    });

    // Слушаем смену состояний FSM
    this.fsm.subscribe((from, to, context) => {
      this.logger.debug(`FSM transition: ${from} -> ${to}`);
      this.eventBus.emit('delivery:stateChanged', { from, to, context });

      if (to === 'pvzSelected' && context.selectedPvz) {
        this.hiddenFields.updateFields({
          pvzId: context.selectedPvz.id,
          deliveryPrice: context.calculatedPrice || context.selectedPvz.price || 0,
          deliveryAddress: context.selectedPvz.address,
          checkoutId: context.checkoutSessionId || undefined,
        });

        const finalPrice = context.calculatedPrice || context.selectedPvz.price || 0;
        this.cartObserver.updateDeliveryPriceInTcart(finalPrice);
        this.triggerButton?.setSelectedPvz(context.selectedPvz);
      }
    });

    this.mountTriggerButton();
  }

  /**
   * Монтирование кнопки в форму Tilda
   */
  private mountTriggerButton(): void {
    if (typeof document === 'undefined') return;

    this.triggerButton = new TildaTriggerButton({
      onClick: () => this.openPicker(),
    });

    // Ищем контейнер корзины ST100
    const mountInterval = setInterval(() => {
      const deliveryContainer =
        document.querySelector('.t-delivery__variants') ||
        document.querySelector('.t706__cartwin-totalamount') ||
        document.getElementById('ozon-delivery-root');

      if (deliveryContainer && !document.querySelector('.ozon-tilda-btn')) {
        const btn = this.triggerButton!.mount();
        deliveryContainer.appendChild(btn);
        clearInterval(mountInterval);
      }
    }, 500);
  }

  /**
   * Открытие модального окна / шторки выбора ПВЗ
   */
  public async openPicker(): Promise<void> {
    const currentContext = this.fsm.getContext();
    this.fsm.openPvzPicker();
    this.eventBus.emit('delivery:pvzOpened', { city: currentContext.city });

    try {
      // Загрузка списка ПВЗ через Gateway
      const points = await this.gatewayClient.getPoints({ city: currentContext.city });

      this.activeModal = new PvzModal({
        city: currentContext.city,
        points,
        yandexMapsApiKey: this.config.yandexMapsApiKey,
        theme: this.config.theme,
        onSelect: async (point: DeliveryPoint) => {
          this.logger.info('Выбран ПВЗ:', point);
          
          // Расчет стоимости для выбранного ПВЗ
          try {
            this.fsm.startCalculating();
            const items = this.cartObserver.getCartItems();
            const calc = await this.gatewayClient.calculateCheckout({
              city: currentContext.city,
              phone: currentContext.phone || '79000000000',
              items,
              mapPointId: point.id,
            });

            this.fsm.selectPvz({
              id: point.id,
              address: point.address,
              lat: point.lat,
              lng: point.lng,
              price: calc.price,
              minDeliveryDays: point.minDeliveryDays,
              maxDeliveryDays: point.maxDeliveryDays,
            });
            this.fsm.checkoutSuccess({ price: calc.price, sessionId: calc.sessionId, ttlSeconds: calc.ttlSeconds });
          } catch (err: any) {
            this.logger.error('Ошибка расчета стоимости checkout:', err);
            // Fallback на фикс цену
            this.fsm.selectPvz({
              id: point.id,
              address: point.address,
              lat: point.lat,
              lng: point.lng,
              price: this.config.fixedDeliveryPrice,
            });
          }
        },
        onClose: () => {
          this.eventBus.emit('delivery:pvzClosed');
          this.activeModal = null;
        },
      });

      await this.activeModal.open();
    } catch (err: any) {
      this.logger.error('Не удалось загрузить список ПВЗ:', err);
      alert('Не удалось загрузить список пунктов выдачи. Попробуйте еще раз.');
    }
  }
}

// Автоматическая инициализация в браузере
if (typeof window !== 'undefined') {
  (window as any).OzonDelivery = OzonDeliveryWidget;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new OzonDeliveryWidget());
  } else {
    new OzonDeliveryWidget();
  }
}
