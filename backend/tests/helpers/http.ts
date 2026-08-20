import type { Request, Response } from 'express';

export function mockReq(partial: Record<string, unknown> = {}): Request {
  return {
    body: {},
    query: {},
    params: {},
    headers: {},
    ...partial,
  } as Request;
}

export function mockRes(): Response & {
  statusCode: number;
  body: unknown;
  headers: Record<string, string>;
  cookieCalls: { name: string; value: string; options?: unknown }[];
  clearCookieCalls: { name: string; options?: unknown }[];
} {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    cookieCalls: [] as { name: string; value: string; options?: unknown }[],
    clearCookieCalls: [] as { name: string; options?: unknown }[],
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(data: unknown) {
      res.body = data;
      return res;
    },
    cookie(name: string, value: string, options?: unknown) {
      res.headers[`set-cookie:${name}`] = `${name}=${value}`;
      res.cookieCalls.push({ name, value, options });
      return res;
    },
    clearCookie(name: string, options?: unknown) {
      res.clearCookieCalls.push({ name, options });
      return res;
    },
    setHeader(name: string, value: string) {
      res.headers[name] = value;
      return res;
    },
    end() {
      return res;
    },
  };
  return res as Response & {
    statusCode: number;
    body: unknown;
    headers: Record<string, string>;
    cookieCalls: { name: string; value: string; options?: unknown }[];
    clearCookieCalls: { name: string; options?: unknown }[];
  };
}
