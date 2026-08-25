/**
 * Модуль сбора анонимной телеметрии воронки оформления доставки.
 * @see docs/LOGGING_TELEMETRY.md
 */
export class TelemetryCollector {
    siteToken;
    gatewayUrl;
    enabled;
    sessionId;
    queue = [];
    flushTimer = null;
    constructor(options) {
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
    generateSessionId() {
        return 'ses_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
    }
    bindEvents(bus) {
        bus.on('delivery:init', () => this.track('delivery:init'));
        bus.on('delivery:pvzOpened', (data) => this.track('delivery:pvzOpened', data));
        bus.on('delivery:pvzSelected', (data) => this.track('delivery:pvzSelected', { pvzId: data.point.id, price: data.price }));
        bus.on('delivery:checkoutCalculated', (data) => this.track('delivery:checkoutCalculated', { price: data.price }));
        bus.on('delivery:error', (data) => this.track('delivery:error', { code: data.code, message: data.message }));
        bus.on('delivery:offline', (data) => this.track('delivery:offline', data));
    }
    track(eventName, payload) {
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
    async flush() {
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
            }
            else if (typeof fetch !== 'undefined') {
                await fetch(`${this.gatewayUrl}/v1/telemetry`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ events: batch }),
                    keepalive: true,
                });
            }
        }
        catch {
            // Игнорируем сетевые ошибки телеметрии
        }
    }
    destroy() {
        if (this.flushTimer) {
            clearInterval(this.flushTimer);
            this.flushTimer = null;
        }
        this.flush();
    }
}
//# sourceMappingURL=telemetry.js.map