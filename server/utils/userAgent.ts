import type { Request } from 'express';
import type { DeviceCategory } from '../models/ClickEvent.ts';

export interface ParsedClientMeta {
  deviceType: DeviceCategory;
  browser: string;
  os: string;
  referrer: string;
  country: string | null;
}

export function parseUserAgent(uaRaw?: string): {
  deviceType: DeviceCategory;
  browser: string;
  os: string;
} {
  const ua = (uaRaw || '').trim();
  if (!ua) {
    return { deviceType: 'Unknown', browser: 'Unknown', os: 'Unknown' };
  }

  let deviceType: DeviceCategory = 'Desktop';
  if (/bot|crawler|spider|slurp|mediapartners|facebookexternalhit|twitterbot|linkedinbot|whatsapp|slackbot|discordbot|preview|curl|wget|python-requests/i.test(ua)) {
    deviceType = 'Bot';
  } else if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    deviceType = 'Tablet';
  } else if (/mobi|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/i.test(ua)) {
    deviceType = 'Mobile';
  }

  let browser = 'Other';
  if (/edg\/|edga\/|edgios\//i.test(ua)) {
    browser = 'Edge';
  } else if (/opr\/|opera\//i.test(ua)) {
    browser = 'Opera';
  } else if (/samsungbrowser\//i.test(ua)) {
    browser = 'Samsung Internet';
  } else if (/firefox\/|fxios\//i.test(ua)) {
    browser = 'Firefox';
  } else if (/chrome\/|crios\//i.test(ua)) {
    browser = 'Chrome';
  } else if (/safari\//i.test(ua) && !/chrome|crios|android/i.test(ua)) {
    browser = 'Safari';
  } else if (/curl\//i.test(ua)) {
    browser = 'cURL';
  } else if (deviceType === 'Bot') {
    browser = 'Automated';
  }

  let os = 'Other';
  if (/windows nt/i.test(ua)) {
    os = 'Windows';
  } else if (/iphone|ipad|ipod/i.test(ua)) {
    os = 'iOS';
  } else if (/mac os x|macintosh/i.test(ua)) {
    os = 'macOS';
  } else if (/android/i.test(ua)) {
    os = 'Android';
  } else if (/cros/i.test(ua)) {
    os = 'ChromeOS';
  } else if (/linux/i.test(ua)) {
    os = 'Linux';
  }

  return { deviceType, browser, os };
}

export function extractReferrer(req: Request): string {
  const rawReferrer = req.get('referer') || req.get('referrer') || '';
  if (!rawReferrer) {
    return 'Direct';
  }
  try {
    const parsed = new URL(rawReferrer);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Direct';
    }
    return parsed.hostname.replace(/^www\./i, '').slice(0, 120) || 'Direct';
  } catch {
    return 'Direct';
  }
}

export function extractTrustedCountry(req: Request): string | null {
  const candidates = [
    req.headers['cf-ipcountry'],
    req.headers['x-vercel-ip-country'],
    req.headers['x-geo-country'],
    req.headers['x-country-code'],
  ];

  for (const header of candidates) {
    const value = Array.isArray(header) ? header[0] : header;
    if (typeof value === 'string') {
      const cleaned = value.trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(cleaned) && cleaned !== 'XX' && cleaned !== 'T1') {
        return cleaned;
      }
    }
  }

  return null;
}

export function parseClickMetadata(req: Request): ParsedClientMeta {
  const { deviceType, browser, os } = parseUserAgent(req.get('user-agent'));
  return {
    deviceType,
    browser,
    os,
    referrer: extractReferrer(req),
    country: extractTrustedCountry(req),
  };
}
