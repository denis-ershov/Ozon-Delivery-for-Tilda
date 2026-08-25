/**
 * HTTP-клиент для взаимодействия с apps/gateway по site_token.
 */
export class GatewayClient {
    gatewayUrl;
    siteToken;
    timeoutMs;
    constructor(options) {
        this.gatewayUrl = options.gatewayUrl.replace(/\/+$/, '');
        this.siteToken = options.siteToken;
        this.timeoutMs = options.timeoutMs ?? 10000;
    }
    async request(path, options = {}) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
        const headers = {
            'Content-Type': 'application/json',
            'X-Site-Token': this.siteToken,
            ...options.headers,
        };
        try {
            const response = await fetch(`${this.gatewayUrl}${path}`, {
                ...options,
                headers,
                signal: controller.signal,
            });
            if (!response.ok) {
                let errorData = {};
                try {
                    errorData = await response.json();
                }
                catch {
                    // noop
                }
                throw new Error(errorData.message || `Gateway error HTTP ${response.status}: ${response.statusText}`);
            }
            return (await response.json());
        }
        catch (err) {
            if (err.name === 'AbortError') {
                throw new Error(`Gateway timeout after ${this.timeoutMs}ms`);
            }
            throw err;
        }
        finally {
            clearTimeout(timeoutId);
        }
    }
    async getConfig() {
        return this.request('/v1/config');
    }
    async checkDelivery(params) {
        return this.request('/v1/delivery/check', {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }
    async getPoints(params) {
        return this.request('/v1/delivery/points', {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }
    async calculateCheckout(params) {
        return this.request('/v1/delivery/checkout', {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }
    async createOrder(params) {
        return this.request('/v1/delivery/order', {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }
}
//# sourceMappingURL=gateway-client.js.map