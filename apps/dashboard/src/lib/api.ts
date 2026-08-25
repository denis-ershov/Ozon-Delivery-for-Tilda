/**
 * Типизированный HTTP-клиент для Личного Кабинета Продавца (Dashboard).
 */

const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:3001';

export class DashboardApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl = GATEWAY_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('ozon_tilda_admin_token') || null;
    }
  }

  public setToken(token: string | null): void {
    this.token = token;
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('ozon_tilda_admin_token', token);
      } else {
        localStorage.removeItem('ozon_tilda_admin_token');
      }
    }
  }

  public getToken(): string | null {
    return this.token;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      let errBody: any = {};
      try {
        errBody = await res.json();
      } catch {
        // noop
      }
      throw new Error(errBody.error || errBody.message || `HTTP Error ${res.status}: ${res.statusText}`);
    }

    if (res.status === 204) {
      return null as T;
    }

    return res.json() as Promise<T>;
  }

  // --- Auth ---
  public async login(email: string, password: string) {
    const res = await this.request<{ token: string; account: any }>('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(res.token);
    return res;
  }

  public async register(email: string, password: string, companyName?: string) {
    const res = await this.request<{ token: string; account: any }>('/admin/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, companyName }),
    });
    this.setToken(res.token);
    return res;
  }

  public async getMe() {
    return this.request<any>('/admin/auth/me');
  }

  // --- Sites ---
  public async getSites() {
    return this.request<any[]>('/admin/sites');
  }

  public async createSite(name: string, domain?: string) {
    return this.request<any>('/admin/sites', {
      method: 'POST',
      body: JSON.stringify({ name, domain }),
    });
  }

  public async getSiteSettings(siteId: string) {
    return this.request<any>(`/admin/sites/${siteId}/settings`);
  }

  public async updateSiteSettings(siteId: string, settings: any) {
    return this.request<any>(`/admin/sites/${siteId}/settings`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  public async saveSiteCredentials(siteId: string, creds: {
    ozonClientId: string;
    ozonApiKey: string;
    yandexMapsApiKey?: string;
  }) {
    return this.request<any>(`/admin/sites/${siteId}/credentials`, {
      method: 'POST',
      body: JSON.stringify(creds),
    });
  }

  // --- Orders ---
  public async getOrders(params: {
    siteId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const query = new URLSearchParams();
    if (params.siteId) query.set('siteId', params.siteId);
    if (params.status && params.status !== 'ALL') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return this.request<{ items: any[]; page: number; limit: number }>(`/admin/orders${qs ? `?${qs}` : ''}`);
  }

  public async getOrderDetails(orderId: string) {
    return this.request<any>(`/admin/orders/${orderId}`);
  }

  public async syncOrderStatus(orderId: string) {
    return this.request<any>(`/admin/orders/${orderId}/sync`, {
      method: 'POST',
    });
  }

  // --- Webhooks ---
  public async getWebhooks() {
    return this.request<any[]>('/admin/webhooks');
  }

  public async retryWebhook(logId: string) {
    return this.request<any>(`/admin/webhooks/${logId}/retry`, {
      method: 'POST',
    });
  }

  // --- Analytics ---
  public async getAnalytics() {
    return this.request<any>('/admin/analytics');
  }

  // --- Health ---
  public async checkHealth() {
    return this.request<any>('/healthz');
  }
}

export const api = new DashboardApiClient();
