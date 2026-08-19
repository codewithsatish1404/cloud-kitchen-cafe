import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getApp, startIntegrationApp, stopIntegrationApp } from './harness';

describe('Phase 1 — Health API', () => {
  beforeAll(async () => {
    await startIntegrationApp();
  });

  afterAll(async () => {
    await stopIntegrationApp();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(getApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('unknown routes return 404 JSON', async () => {
    const res = await request(getApp()).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Not found' });
  });
});
