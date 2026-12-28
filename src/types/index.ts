export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export type LinkStatus = 'active' | 'inactive' | 'expired';

export interface ShortUrl {
  id: string;
  originalUrl: string;
  shortCode: string;
  customAlias: string | null;
  shortUrl: string;
  title: string;
  clickCount: number;
  isActive: boolean;
  status: LinkStatus;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UrlsResponse {
  items: ShortUrl[];
  pagination: Pagination;
}

export interface TimeSeriesPoint {
  date: string;
  clicks: number;
}

export interface MonthlySeriesPoint {
  month: string;
  clicks: number;
}

export interface BreakdownItem {
  name: string;
  value: number;
}

export interface ClickEventItem {
  id: string;
  urlId?: string;
  shortCode?: string;
  title?: string;
  clickedAt: string;
  referrer: string;
  deviceType: string;
  browser: string;
  os?: string;
  country: string | null;
}

export interface AnalyticsOverview {
  range: string;
  summary: {
    totalLinks: number;
    totalClicks: number;
    activeLinks: number;
    expiredLinks: number;
    inactiveLinks: number;
    clicksInRange: number;
  };
  popularLinks: ShortUrl[];
  dailyClicks: TimeSeriesPoint[];
  monthlyClicks: MonthlySeriesPoint[];
  devices: BreakdownItem[];
  browsers: BreakdownItem[];
  referrers: BreakdownItem[];
  countries: BreakdownItem[];
  recentActivity: ClickEventItem[];
}

export interface LinkAnalyticsResponse {
  url: ShortUrl;
  range: string;
  clicksInRange: number;
  dailyClicks: TimeSeriesPoint[];
  monthlyClicks: MonthlySeriesPoint[];
  devices: BreakdownItem[];
  browsers: BreakdownItem[];
  referrers: BreakdownItem[];
  countries: BreakdownItem[];
  recentClicks: ClickEventItem[];
}

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
  database: {
    configured: boolean;
    connected: boolean;
    state: string;
    hint?: 'not_configured' | 'ip_whitelist' | 'auth_failed' | 'dns_failed' | 'network_error' | null;
  };
}
