/**
 * Типизированный HTTP-клиент для Личного Кабинета Продавца (Dashboard).
 */

const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:3001';

export class DashboardApiClient {
  private baseUrl: string;
  private token: string | null = null;
  private authPromise: Promise<string> | null = null;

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
    if (!this.token && typeof window !== 'undefined') {
      this.token = localStorage.getItem('ozon_tilda_admin_token') || null;
    }
    return this.token;
  }

  public async ensureAuth(): Promise<string> {
    const existing = this.getToken();
    if (existing) return existing;

    if (this.authPromise) {
      return this.authPromise;
    }

    this.authPromise = (async () => {
      try {
        const res = await this.demoLogin();
        return res.token;
      } catch (err) {
        console.warn('Автоматический вход в демо-кабинет не удался:', err);
        return '';
      } finally {
        this.authPromise = null;
      }
    })();

    return this.authPromise;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const method = (options.method || 'GET').toUpperCase();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    let token = this.getToken();
    if (!token && !path.startsWith('/admin/auth/') && !path.startsWith('/healthz')) {
      token = await this.ensureAuth();
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const fetchOptions: RequestInit = {
      ...options,
      headers,
    };

    // Если POST/PUT без тела, передаем пустой JSON объект
    if ((method === 'POST' || method === 'PUT') && !fetchOptions.body) {
      fetchOptions.body = JSON.stringify({});
    }

    const res = await fetch(`${this.baseUrl}${path}`, fetchOptions);

    if (res.status === 401 && !path.startsWith('/admin/auth/')) {
      try {
        const auth = await this.demoLogin();
        headers['Authorization'] = `Bearer ${auth.token}`;
        fetchOptions.headers = headers;
        const retryRes = await fetch(`${this.baseUrl}${path}`, fetchOptions);
        if (retryRes.ok) {
          return retryRes.status === 204 ? (null as T) : ((await retryRes.json()) as T);
        }
      } catch {
        // noop
      }
    }

    if (!res.ok) {
      let errorMessage = `Ошибка сервера: ${res.status} ${res.statusText}`;
      try {
        const errorData = await res.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch {
        // noop
      }
      throw new Error(errorMessage);
    }

    if (res.status === 204) {
      return null as T;
    }

    return (await res.json()) as T;
  }

  // --- Методы аутентификации ---
  public async demoLogin(): Promise<{ token: string; account: any }> {
    const res = await this.request<{ token: string; account: any }>('/admin/auth/demo', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res?.token) {
      this.setToken(res.token);
    }
    return res;
  }

  public async login(
    dataOrEmail: { email: string; password: string } | string,
    maybePassword?: string
  ): Promise<{ token: string; account: any }> {
    const payload =
      typeof dataOrEmail === 'string'
        ? { email: dataOrEmail, password: maybePassword || '' }
        : dataOrEmail;

    const res = await this.request<{ token: string; account: any }>('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res?.token) {
      this.setToken(res.token);
    }
    return res;
  }

  public async register(
    dataOrEmail: { email: string; password: string; companyName?: string } | string,
    maybePassword?: string,
    maybeCompany?: string
  ): Promise<{ token: string; account: any }> {
    const payload =
      typeof dataOrEmail === 'string'
        ? { email: dataOrEmail, password: maybePassword || '', companyName: maybeCompany }
        : dataOrEmail;

    const res = await this.request<{ token: string; account: any }>('/admin/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res?.token) {
      this.setToken(res.token);
    }
    return res;
  }

  public async getProfile(): Promise<any> {
    return this.request<any>('/admin/auth/me');
  }

  // --- Сайты и настройки ---
  public async getSites(): Promise<any[]> {
    return this.request<any[]>('/admin/sites');
  }

  public async createSite(data: { name: string; domain?: string }): Promise<any> {
    return this.request<any>('/admin/sites', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async getSiteSettings(siteId: string): Promise<any> {
    return this.request<any>(`/admin/sites/${siteId}/settings`);
  }

  public async updateSiteSettings(siteId: string, settings: any): Promise<any> {
    return this.request<any>(`/admin/sites/${siteId}/settings`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  public async saveSiteCredentials(
    siteId: string,
    credentials: { ozonClientId: string; ozonApiKey: string; yandexMapsApiKey?: string }
  ): Promise<any> {
    return this.request<any>(`/admin/sites/${siteId}/credentials`, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  // --- Заказы ---
  public async getOrders(params: {
    siteId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{ items: any[]; page?: number; limit?: number }> {
    const query = new URLSearchParams();
    if (params.siteId) query.set('siteId', params.siteId);
    if (params.status) query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return this.request<{ items: any[]; page?: number; limit?: number }>(
      `/admin/orders${qs ? `?${qs}` : ''}`
    );
  }

  public async getOrderDetail(orderId: string): Promise<any> {
    return this.request<any>(`/admin/orders/${orderId}`);
  }

  public async syncOrderStatus(orderId: string): Promise<any> {
    return this.request<any>(`/admin/orders/${orderId}/sync`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  public async getCancelReasons(): Promise<Array<{ id: number; title: string }>> {
    return this.request<Array<{ id: number; title: string }>>('/admin/orders/cancel-reasons');
  }

  public async cancelOrder(
    orderId: string,
    dataOrReason: { cancelReasonId: number; comment?: string } | number,
    maybeComment?: string
  ): Promise<any> {
    const payload =
      typeof dataOrReason === 'number'
        ? { cancelReasonId: dataOrReason, comment: maybeComment }
        : dataOrReason;

    return this.request<any>(`/admin/orders/${orderId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public async getOrderPostingMarks(orderId: string): Promise<any> {
    return this.request<any>(`/admin/orders/${orderId}/marks`);
  }

  // --- Вебхуки ---
  public async getWebhookLogs(): Promise<any[]> {
    return this.request<any[]>('/admin/webhooks');
  }

  public async getWebhooks(): Promise<any[]> {
    return this.getWebhookLogs();
  }

  public async retryWebhook(logId: string): Promise<any> {
    return this.request<any>(`/admin/webhooks/${logId}/retry`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  // --- Аналитика ---
  public async getAnalytics(): Promise<any> {
    return this.request<any>('/admin/analytics');
  }

  // --- Health Check ---
  public async checkHealth(): Promise<{ status: string; uptime: number }> {
    return this.request<{ status: string; uptime: number }>('/healthz');
  }
}

export const api = new DashboardApiClient();
