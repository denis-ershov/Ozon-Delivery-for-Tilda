/**
 * Модуль сбора анонимной телеметрии воронки оформления доставки.
 * @see docs/LOGGING_TELEMETRY.md
 */

import type { TypedEventBus } from './event-bus.js';

export interface TelemetryEvent {
  eventName: string;
  timestamp: number;
  siteToken: string;
  sessionId: string;
  payload?: Record<string, unknown>;
}

export interface TelemetryCollectorOptions {
  siteToken: string;
  gatewayUrl: string;
  enabled?: boolean;
  flushIntervalMs?: number;
  eventBus?: TypedEventBus;
}

export class TelemetryCollector {
  private siteToken: string;
  private gatewayUrl: string;
  private enabled: boolean;
  private sessionId: string;
  private queue: TelemetryEvent[] = [];
  private flushTimer: ReturnType<typeof setInterval> | null = null;

  constructor(options: TelemetryCollectorOptions) {
    this.siteToken = options.siteToken;
    this.gatewayUrl = options.gatewayUrl;
    this.enabled = options.enabled ?? true;
    this.sessionId = this.generateSessionId();

    if (this.enabled) {
      this.flushTimer = setInterval(() => {
        this.flush();
      }, options.flushIntervalMs ?? 15000);

      if (options.eventBus) {
        this.bindEvents(options.eventBus);
      }
    }
  }

  private generateSessionId(): string {
    return 'ses_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
  }

  private bindEvents(bus: TypedEventBus): void {
    bus.on('delivery:init', () => this.track('delivery:init'));
    bus.on('delivery:pvzOpened', (data) => this.track('delivery:pvzOpened', data));
    bus.on('delivery:pvzSelected', (data) =>
      this.track('delivery:pvzSelected', { pvzId: data.point.id, price: data.price })
    );
    bus.on('delivery:checkoutCalculated', (data) =>
      this.track('delivery:checkoutCalculated', { price: data.price })
    );
    bus.on('delivery:error', (data) =>
      this.track('delivery:error', { code: data.code, message: data.message })
    );
    bus.on('delivery:offline', (data) => this.track('delivery:offline', data));
  }

  public track(eventName: string, payload?: Record<string, unknown>): void {
    if (!this.enabled) {
      return;
    }

    this.queue.push({
      eventName,
      timestamp: Date.now(),
      siteToken: this.siteToken,
      sessionId: this.sessionId,
      payload,
    });

    if (this.queue.length >= 10) {
      this.flush();
    }
  }

  public async flush(): Promise<void> {
    if (this.queue.length === 0 || !this.enabled || !this.gatewayUrl) {
      return;
    }

    const batch = [...this.queue];
    this.queue = [];

    try {
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        const blob = new Blob([JSON.stringify({ events: batch })], {
          type: 'application/json',
        });
        navigator.sendBeacon(`${this.gatewayUrl}/v1/telemetry`, blob);
      } else if (typeof fetch !== 'undefined') {
        await fetch(`${this.gatewayUrl}/v1/telemetry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ events: batch }),
          keepalive: true,
        });
      }
    } catch {
      // Игнорируем сетевые ошибки телеметрии
    }
  }

  public destroy(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    this.flush();
  }
}
