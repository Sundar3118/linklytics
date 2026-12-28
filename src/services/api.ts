import type {
  AnalyticsOverview,
  HealthResponse,
  LinkAnalyticsResponse,
  ShortUrl,
  UrlsResponse,
  User,
} from '../types';

// Keep JWT strictly in JS memory rather than localStorage or sessionStorage.
let authToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function setOnUnauthorized(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  requiresAuth = false
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && requiresAuth && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    throw new ApiError(
      response.status,
      (data && typeof data.error === 'string' && data.error) || `Request failed (${response.status})`,
      data && typeof data.code === 'string' ? data.code : undefined
    );
  }

  return data as T;
}

export const api = {
  health(): Promise<HealthResponse> {
    return request<HealthResponse>('/api/health');
  },

  retryHealth(): Promise<HealthResponse> {
    return request<HealthResponse>('/api/health/retry', { method: 'POST' });
  },

  resolvePublicCode(code: string): Promise<{ code: string; status: string; expiresAt?: string | null }> {
    return request(`/api/public/resolve/${encodeURIComponent(code)}`);
  },

  register(input: { name: string; email: string; password: string }): Promise<{ token: string; user: User }> {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  login(input: { email: string; password: string }): Promise<{ token: string; user: User }> {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  logout(): Promise<{ message: string }> {
    return request('/api/auth/logout', { method: 'POST' });
  },

  getMe(): Promise<{ user: User }> {
    return request('/api/auth/me', {}, true);
  },

  updateProfile(input: { name: string }): Promise<{ user: User }> {
    return request(
      '/api/auth/profile',
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
      true
    );
  },

  changePassword(input: { currentPassword: string; newPassword: string }): Promise<{ message: string }> {
    return request(
      '/api/auth/password',
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
      true
    );
  },

  listUrls(params: {
    search?: string;
    status?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }): Promise<UrlsResponse> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.sort) query.set('sort', params.sort);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<UrlsResponse>(`/api/urls${qs ? `?${qs}` : ''}`, {}, true);
  },

  createUrl(input: {
    originalUrl: string;
    title?: string;
    customAlias?: string;
    expiresAt?: string | null;
  }): Promise<{ url: ShortUrl }> {
    return request(
      '/api/urls',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      true
    );
  },

  getUrl(id: string): Promise<{ url: ShortUrl }> {
    return request(`/api/urls/${encodeURIComponent(id)}`, {}, true);
  },

  updateUrl(
    id: string,
    input: {
      originalUrl?: string;
      title?: string;
      customAlias?: string | null;
      isActive?: boolean;
      expiresAt?: string | null;
    }
  ): Promise<{ url: ShortUrl }> {
    return request(
      `/api/urls/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
      true
    );
  },

  deleteUrl(id: string): Promise<{ message: string }> {
    return request(
      `/api/urls/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    );
  },

  getOverviewAnalytics(range: string): Promise<AnalyticsOverview> {
    return request<AnalyticsOverview>(
      `/api/analytics/overview?range=${encodeURIComponent(range)}`,
      {},
      true
    );
  },

  getLinkAnalytics(id: string, range: string): Promise<LinkAnalyticsResponse> {
    return request<LinkAnalyticsResponse>(
      `/api/urls/${encodeURIComponent(id)}/analytics?range=${encodeURIComponent(range)}`,
      {},
      true
    );
  },

  async downloadQrPng(id: string, shortCode: string): Promise<void> {
    const headers = new Headers();
    if (authToken) {
      headers.set('Authorization', `Bearer ${authToken}`);
    }
    const response = await fetch(`/api/urls/${encodeURIComponent(id)}/qr?download=1`, {
      headers,
    });
    if (!response.ok) {
      throw new ApiError(response.status, 'Failed to download QR code.');
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `linklytics-qr-${shortCode}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  },
};
