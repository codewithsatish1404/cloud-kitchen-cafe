import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  auth,
  getApp,
  loginAdmin,
  registerAndApproveWorker,
  startIntegrationApp,
  stopIntegrationApp,
} from './harness';

describe('Phase 5 — Sales', () => {
  beforeAll(async () => {
    await startIntegrationApp();
  });

  afterAll(async () => {
    await stopIntegrationApp();
  });

  it('worker submits a PENDING sale, admin verifies it, then analytics include it', async () => {
    const worker = await registerAndApproveWorker(`sales-worker-${Date.now()}@cafe.test`);
    const admin = await loginAdmin();
    const recipes = await request(getApp())
      .get('/api/recipes')
      .query({ search: 'Zesty' })
      .set(auth(admin.accessToken));
    const recipeId = recipes.body.recipes[0].id;

    const created = await request(getApp())
      .post('/api/sales')
      .set(auth(worker.accessToken))
      .send({ recipeId, quantity: 2, action: 'add', size: 'regular' });
    expect(created.status).toBe(201);
    expect(created.body.sale.status).toBe('PENDING');
    const saleId = created.body.sale.id;

    const pending = await request(getApp()).get('/api/admin/sales').set(auth(admin.accessToken));
    expect(pending.body.sales.some((sale: { id: string }) => sale.id === saleId)).toBe(true);

    const verified = await request(getApp())
      .patch(`/api/admin/sales/${saleId}`)
      .set(auth(admin.accessToken))
      .send({ action: 'verify' });
    expect(verified.status).toBe(200);
    expect(verified.body.sale.status).toBe('VERIFIED');

    const analytics = await request(getApp())
      .get('/api/admin/analytics')
      .query({ period: '1y' })
      .set(auth(admin.accessToken));
    expect(analytics.status).toBe(200);
    expect(analytics.body.orderCount).toBeGreaterThanOrEqual(1);
    expect(analytics.body.totalRevenue).toBeGreaterThanOrEqual(300);
  });

  it('admin can reject a pending sale', async () => {
    const worker = await registerAndApproveWorker(`reject-worker-${Date.now()}@cafe.test`);
    const admin = await loginAdmin();
    const recipes = await request(getApp())
      .get('/api/recipes')
      .query({ search: 'Avocado' })
      .set(auth(admin.accessToken));
    const recipeId = recipes.body.recipes[0].id;

    const created = await request(getApp())
      .post('/api/sales')
      .set(auth(worker.accessToken))
      .send({ recipeId, quantity: 1, action: 'add', size: 'regular' });

    const rejected = await request(getApp())
      .patch(`/api/admin/sales/${created.body.sale.id}`)
      .set(auth(admin.accessToken))
      .send({ action: 'reject' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.sale.status).toBe('REJECTED');
  });

  it('rejects an unauthenticated sale submit', async () => {
    const res = await request(getApp()).post('/api/sales').send({ recipeId: '507f1f77bcf86cd799439011', quantity: 1 });
    expect(res.status).toBe(401);
  });
});
