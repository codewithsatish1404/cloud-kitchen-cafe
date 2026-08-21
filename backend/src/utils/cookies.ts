import type { CookieOptions, Request, Response } from 'express';

export const ACCESS_COOKIE = 'ck_access';
export const REFRESH_COOKIE = 'ck_refresh';

function durationToMs(value: string, fallbackMs: number): number {
  const match = /^(\d+)([smhd])$/.exec(value.trim());
  if (!match) {
    return fallbackMs;
  }
  const amount = Number(match[1]);
  const unit = match[2];
  if (unit === 's') {
    return amount * 1000;
  }
  if (unit === 'm') {
    return amount * 60_000;
  }
  if (unit === 'h') {
    return amount * 3_600_000;
  }
  return amount * 86_400_000;
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) {
    return cookies;
  }

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) {
      continue;
    }
    const name = part.slice(0, separator).trim();
    const raw = part.slice(separator + 1).trim();
    if (!name) {
      continue;
    }
    try {
      cookies[name] = decodeURIComponent(raw);
    } catch {
      cookies[name] = raw;
    }
  }

  return cookies;
}

export function readCookie(req: Request, name: string): string {
  return parseCookies(req.headers.cookie)[name] ?? '';
}

function authCookieOptions(kind: 'access' | 'refresh'): CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  const maxAge =
    kind === 'access'
      ? durationToMs(process.env.JWT_ACCESS_EXPIRES || '15m', 15 * 60_000)
      : durationToMs(process.env.JWT_REFRESH_EXPIRES || '7d', 7 * 86_400_000);

  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/api',
    maxAge,
    ...(isProd ? { partitioned: true } : {}),
  };
}

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie(ACCESS_COOKIE, accessToken, authCookieOptions('access'));
  res.cookie(REFRESH_COOKIE, refreshToken, authCookieOptions('refresh'));
}

export function clearAuthCookies(res: Response): void {
  const base = authCookieOptions('access');
  const clearOpts = {
    path: base.path,
    secure: base.secure,
    sameSite: base.sameSite,
    httpOnly: true,
    ...(base.partitioned ? { partitioned: true } : {}),
  };
  res.clearCookie(ACCESS_COOKIE, clearOpts);
  res.clearCookie(REFRESH_COOKIE, clearOpts);
}
