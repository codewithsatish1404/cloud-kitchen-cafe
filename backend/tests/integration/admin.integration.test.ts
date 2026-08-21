import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  WORKER_PASSWORD,
  auth,
  getApp,
  loginAdmin,
  startIntegrationApp,
  stopIntegrationApp,
} from './harness';

describe('Phase 4 — Admin', () => {
  beforeAll(async () => {
    await startIntegrationApp();
  });

  afterAll(async () => {
    await stopIntegrationApp();
  });

  it('returns badge counts, lists workers, and approves then deactivates a worker', async () => {
    const email = `admin-flow-${Date.now()}@cafe.test`;
    await request(getApp()).post('/api/auth/register').send({
      name: 'Temp Worker',
      email,
      password: WORKER_PASSWORD,
    });

    const admin = await loginAdmin();
    const headers = auth(admin);

    const badges = await request(getApp()).get('/api/admin/badges').set(headers);
    expect(badges.status).toBe(200);
    expect(badges.body.pendingWorkers).toBeGreaterThanOrEqual(1);

    const workers = await request(getApp()).get('/api/admin/workers').set(headers);
    expect(workers.status).toBe(200);
    const worker = workers.body.workers.find((item: { email: string }) => item.email === email);
    expect(worker.status).toBe('PENDING');

    const approved = await request(getApp())
      .patch(`/api/admin/workers/${worker.id}`)
      .set(headers)
      .send({ action: 'approve' });
    expect(approved.body.worker.status).toBe('ACTIVE');

    const deactivated = await request(getApp())
      .patch(`/api/admin/workers/${worker.id}`)
      .set(headers)
      .send({ action: 'deactivate' });
    expect(deactivated.body.worker.status).toBe('DEACTIVATED');

    const after = await request(getApp()).get('/api/admin/workers').set(headers);
    expect(after.body.workers.find((item: { email: string }) => item.email === email)).toBeUndefined();

    const loginRes = await request(getApp()).post('/api/auth/login').send({ email, password: WORKER_PASSWORD });
    expect(loginRes.status).toBe(401);
  });

  it('rejects a worker registration', async () => {
    const email = `reject-flow-${Date.now()}@cafe.test`;
    await request(getApp()).post('/api/auth/register').send({
      name: 'Reject Me',
      email,
      password: WORKER_PASSWORD,
    });
    const admin = await loginAdmin();
    const workers = await request(getApp()).get('/api/admin/workers').set(auth(admin));
    const worker = workers.body.workers.find((item: { email: string }) => item.email === email);
    const res = await request(getApp())
      .patch(`/api/admin/workers/${worker.id}`)
      .set(auth(admin))
      .send({ action: 'reject' });
    expect(res.body.worker.status).toBe('REJECTED');
  });

  it('returns analytics for a period and can reset sales after password confirm', async () => {
    const admin = await loginAdmin();
    const headers = auth(admin);

    const analytics = await request(getApp()).get('/api/admin/analytics').query({ period: 'today' }).set(headers);
    expect(analytics.status).toBe(200);
    expect(analytics.body).toHaveProperty('totalRevenue');
    expect(analytics.body).toHaveProperty('orderCount');
    expect(analytics.body).toHaveProperty('series');

    const reset = await request(getApp()).post('/api/admin/analytics/reset').set(headers).send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    expect(reset.status).toBe(200);
    expect(reset.body.deleted).toBeGreaterThanOrEqual(0);

    const after = await request(getApp()).get('/api/admin/analytics').query({ period: '1y' }).set(headers);
    expect(after.status).toBe(200);
    expect(after.body.orderCount).toBe(0);
    expect(after.body.totalRevenue).toBe(0);
  });

  it('returns analytics for each dashboard period without server errors', async () => {
    const admin = await loginAdmin();
    const headers = auth(admin);
    for (const period of ['today', '7d', '30d', '3m', '6m']) {
      const res = await request(getApp()).get('/api/admin/analytics').query({ period }).set(headers);
      expect(res.status, period).toBe(200);
      expect(res.body.period).toBe(period);
      expect(res.body).toHaveProperty('saleGrowthPercent');
      expect(res.body).toHaveProperty('ordersGrowthPercent');
      expect(res.body.saleGrowthPercent === null || Number.isFinite(res.body.saleGrowthPercent)).toBe(true);
      expect(res.body.ordersGrowthPercent === null || Number.isFinite(res.body.ordersGrowthPercent)).toBe(true);
    }
  });

  it('blocks admin routes for anonymous callers', async () => {
    const res = await request(getApp()).get('/api/admin/badges');
    expect(res.status).toBe(401);
  });
});
