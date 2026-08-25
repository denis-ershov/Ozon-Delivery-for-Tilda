/**
 * HTTP-клиент для взаимодействия с apps/gateway по site_token.
 */

import type { DeliveryProvider } from './provider.js';
import type {
  DeliveryCheckParams,
  DeliveryCheckResult,
  DeliveryPointsParams,
  DeliveryPoint,
  DeliveryCheckoutParams,
  DeliveryCheckoutResult,
  CreateOrderParams,
  CreateOrderResult,
} from './types.js';

export interface GatewayClientOptions {
  gatewayUrl: string;
  siteToken: string;
  timeoutMs?: number;
}

export class GatewayClient implements DeliveryProvider {
  private gatewayUrl: string;
  private siteToken: string;
  private timeoutMs: number;

  constructor(options: GatewayClientOptions) {
    this.gatewayUrl = options.gatewayUrl.replace(/\/+$/, '');
    this.siteToken = options.siteToken;
    this.timeoutMs = options.timeoutMs ?? 10000;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Site-Token': this.siteToken,
      ...(options.headers as Record<string, string>),
    };

    try {
      const response = await fetch(`${this.gatewayUrl}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorData: any = {};
        try {
          errorData = await response.json();
        } catch {
          // noop
        }
        throw new Error(
          errorData.message || `Gateway error HTTP ${response.status}: ${response.statusText}`
        );
      }

      return (await response.json()) as T;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error(`Gateway timeout after ${this.timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  public async getConfig<T = any>(): Promise<T> {
    return this.request<T>('/v1/config');
  }

  public async checkDelivery(params: DeliveryCheckParams): Promise<DeliveryCheckResult> {
    return this.request<DeliveryCheckResult>('/v1/delivery/check', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  public async getPoints(params: DeliveryPointsParams): Promise<DeliveryPoint[]> {
    return this.request<DeliveryPoint[]>('/v1/delivery/points', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  public async calculateCheckout(
    params: DeliveryCheckoutParams
  ): Promise<DeliveryCheckoutResult> {
    return this.request<DeliveryCheckoutResult>('/v1/delivery/checkout', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  public async createOrder(params: CreateOrderParams): Promise<CreateOrderResult> {
    return this.request<CreateOrderResult>('/v1/delivery/order', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }
}
