import crypto from 'node:crypto';
import type { Request } from 'express';
import { env } from '../config/env.ts';

const SHORT_CODE_ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const RESERVED_SHORT_CODES = new Set([
  'api',
  'r',
  'login',
  'register',
  'signup',
  'signin',
  'logout',
  'dashboard',
  'links',
  'analytics',
  'settings',
  'expired',
  'not-found',
  'link-error',
  'health',
  'assets',
  'src',
  'favicon',
  'robots',
  'sitemap',
  'static',
  'admin',
  'auth',
  'docs',
]);

export const SHORT_CODE_REGEX = /^[a-zA-Z0-9_-]{3,40}$/;

export function generateShortCode(length = 7): string {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += SHORT_CODE_ALPHABET[bytes[i] % SHORT_CODE_ALPHABET.length];
  }
  return code;
}

export function isReservedCode(code: string): boolean {
  return RESERVED_SHORT_CODES.has(code.toLowerCase());
}

export function validateAlias(alias: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = alias.trim();
  if (!SHORT_CODE_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Custom alias must be 3–40 characters and contain only letters, numbers, hyphens, or underscores.',
    };
  }
  if (isReservedCode(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'This alias is reserved by Linklytics. Please choose a different one.',
    };
  }
  return { valid: true, normalized };
}

export function validateAndNormalizeUrl(
  rawUrl: string,
  currentHost?: string
): { valid: boolean; url?: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Destination URL is required.' };
  }
  if (trimmed.length > 2048) {
    return { valid: false, error: 'Destination URL cannot exceed 2048 characters.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Enter a valid URL starting with http:// or https://.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only http:// and https:// destination URLs are permitted.' };
  }

  if (!parsed.hostname || parsed.hostname.length < 2) {
    return { valid: false, error: 'Destination URL must include a valid hostname.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'Destination URLs containing embedded credentials are not allowed.' };
  }

  if (currentHost) {
    const normalizedCurrentHost = currentHost.split(':')[0].toLowerCase();
    const targetHost = parsed.hostname.toLowerCase();
    const configuredAppHost = (() => {
      if (!env.appUrl) return '';
      try {
        return new URL(env.appUrl).hostname.toLowerCase();
      } catch {
        return '';
      }
    })();

    if (
      targetHost === normalizedCurrentHost ||
      (configuredAppHost && targetHost === configuredAppHost)
    ) {
      return {
        valid: false,
        error: 'Shortening links that point back to this Linklytics domain is blocked to prevent redirect loops.',
      };
    }
  }

  return { valid: true, url: parsed.toString() };
}

export function getPublicBaseUrl(req: Request): string {
  if (env.appUrl) {
    return env.appUrl;
  }
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : (forwardedProto || req.protocol || 'http').split(',')[0].trim();
  const forwardedHost = req.headers['x-forwarded-host'];
  const host = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : forwardedHost || req.get('host') || `localhost:${env.port}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

export function computeLinkStatus(url: { isActive: boolean; expiresAt?: Date | null }): 'active' | 'inactive' | 'expired' {
  if (url.expiresAt && new Date(url.expiresAt).getTime() <= Date.now()) {
    return 'expired';
  }
  if (!url.isActive) {
    return 'inactive';
  }
  return 'active';
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
