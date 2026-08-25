/**
 * HTTP-клиент для взаимодействия с apps/gateway по site_token.
 */
import type { DeliveryProvider } from './provider.js';
import type { DeliveryCheckParams, DeliveryCheckResult, DeliveryPointsParams, DeliveryPoint, DeliveryCheckoutParams, DeliveryCheckoutResult, CreateOrderParams, CreateOrderResult } from './types.js';
export interface GatewayClientOptions {
    gatewayUrl: string;
    siteToken: string;
    timeoutMs?: number;
}
export declare class GatewayClient implements DeliveryProvider {
    private gatewayUrl;
    private siteToken;
    private timeoutMs;
    constructor(options: GatewayClientOptions);
    private request;
    getConfig<T = any>(): Promise<T>;
    checkDelivery(params: DeliveryCheckParams): Promise<DeliveryCheckResult>;
    getPoints(params: DeliveryPointsParams): Promise<DeliveryPoint[]>;
    calculateCheckout(params: DeliveryCheckoutParams): Promise<DeliveryCheckoutResult>;
    createOrder(params: CreateOrderParams): Promise<CreateOrderResult>;
}
//# sourceMappingURL=gateway-client.d.ts.map