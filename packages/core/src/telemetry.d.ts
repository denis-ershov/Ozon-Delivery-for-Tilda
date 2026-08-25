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
export declare class TelemetryCollector {
    private siteToken;
    private gatewayUrl;
    private enabled;
    private sessionId;
    private queue;
    private flushTimer;
    constructor(options: TelemetryCollectorOptions);
    private generateSessionId;
    private bindEvents;
    track(eventName: string, payload?: Record<string, unknown>): void;
    flush(): Promise<void>;
    destroy(): void;
}
//# sourceMappingURL=telemetry.d.ts.map