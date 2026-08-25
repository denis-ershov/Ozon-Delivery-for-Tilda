/**
 * Фасад OzonAdapter для управления версиями провайдера.
 */

import type { DeliveryProvider } from '@ozon-tilda/sdk';
import { OzonProviderV1, type OzonProviderCredentials } from './v1/ozon-provider.js';

export class OzonAdapter implements DeliveryProvider {
  private currentProvider: OzonProviderV1;

  constructor(credentials: OzonProviderCredentials) {
    this.currentProvider = new OzonProviderV1(credentials);
  }

  public get v1(): OzonProviderV1 {
    return this.currentProvider;
  }

  public checkDelivery(params: any) {
    return this.currentProvider.checkDelivery(params);
  }

  public getPoints(params: any) {
    return this.currentProvider.getPoints(params);
  }

  public calculateCheckout(params: any) {
    return this.currentProvider.calculateCheckout(params);
  }

  public createOrder(params: any) {
    return this.currentProvider.createOrder(params);
  }
}
