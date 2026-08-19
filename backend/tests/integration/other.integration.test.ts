import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { auth, getApp, loginAdmin, startIntegrationApp, stopIntegrationApp } from './harness';

describe('Phase 6 — Home and kitchen', () => {
  beforeAll(async () => {
    await startIntegrationApp();
  });

  afterAll(async () => {
    await stopIntegrationApp();
  });

  it('GET /api/home/snapshot is public and returns menu boards without prices', async () => {
    const res = await request(getApp()).get('/api/home/snapshot');
    expect(res.status).toBe(200);
    expect(res.body.recipeCount).toBeGreaterThanOrEqual(3);
    expect(res.body.featured).toBeInstanceOf(Array);
    expect(res.body.popular).toBeInstanceOf(Array);
    expect(res.body.bestsellers).toBeInstanceOf(Array);
    expect(res.body.specials).toBeInstanceOf(Array);
    expect(res.body.stations).toBeInstanceOf(Array);
    const card = [...res.body.featured, ...res.body.popular, ...res.body.bestsellers, ...res.body.specials][0];
    expect(card).not.toHaveProperty('price');
  });

  it('GET /api/kitchen/methods requires auth and returns parsed stations', async () => {
    const denied = await request(getApp()).get('/api/kitchen/methods');
    expect(denied.status).toBe(401);

    const admin = await loginAdmin();
    const res = await request(getApp()).get('/api/kitchen/methods').set(auth(admin.accessToken));
    expect(res.status).toBe(200);
    expect(res.body.stations.length).toBeGreaterThan(0);
    const burger = res.body.stations.find((station: { category: string }) => station.category === 'burger');
    expect(burger.sauces.length).toBeGreaterThan(0);
    expect(burger.fillings.length).toBeGreaterThan(0);
    expect(burger.assembly.length).toBeGreaterThan(0);
  });
});
