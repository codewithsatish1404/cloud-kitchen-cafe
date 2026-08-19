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
} {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(data: unknown) {
      res.body = data;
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
  };
}
