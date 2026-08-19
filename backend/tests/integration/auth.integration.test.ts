import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  WORKER_PASSWORD,
  auth,
  getApp,
  login,
  startIntegrationApp,
  stopIntegrationApp,
} from './harness';

describe('Phase 2 — Authentication', () => {
  beforeAll(async () => {
    await startIntegrationApp();
  });

  afterAll(async () => {
    await stopIntegrationApp();
  });

  it('POST /api/auth/register creates a PENDING worker in MongoDB', async () => {
    const email = `new-worker-${Date.now()}@cafe.test`;
    const res = await request(getApp()).post('/api/auth/register').send({
      name: 'New Worker',
      email,
      password: WORKER_PASSWORD,
    });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PENDING');

    const loginRes = await request(getApp()).post('/api/auth/login').send({ email, password: WORKER_PASSWORD });
    expect(loginRes.status).toBe(403);
    expect(loginRes.body.code).toBe('PENDING');
  });

  it('POST /api/auth/login verifies password and returns JWTs for admin', async () => {
    const res = await request(getApp()).post('/api/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.user.status).toBe('ACTIVE');
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.refreshToken).toBeTruthy();
  });

  it('POST /api/auth/login rejects a wrong password', async () => {
    const res = await request(getApp()).post('/api/auth/login').send({
      email: ADMIN_EMAIL,
      password: 'wrong-password',
    });
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me uses JWT middleware and loads the user from MongoDB', async () => {
    const session = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
    const res = await request(getApp()).get('/api/auth/me').set(auth(session.accessToken));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(ADMIN_EMAIL);
    expect(res.body.user.role).toBe('ADMIN');
  });

  it('GET /api/auth/me rejects a missing token', async () => {
    const res = await request(getApp()).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/refresh rotates the refresh token', async () => {
    const session = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
    const res = await request(getApp()).post('/api/auth/refresh').send({ refreshToken: session.refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.refreshToken).toBeTruthy();
    expect(res.body.refreshToken).not.toBe(session.refreshToken);

    const reused = await request(getApp()).post('/api/auth/refresh').send({ refreshToken: session.refreshToken });
    expect(reused.status).toBe(401);
  });

  it('POST /api/auth/logout removes the refresh token', async () => {
    const session = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
    const res = await request(getApp())
      .post('/api/auth/logout')
      .set(auth(session.accessToken))
      .send({ refreshToken: session.refreshToken });
    expect(res.status).toBe(200);

    const refreshRes = await request(getApp())
      .post('/api/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    expect(refreshRes.status).toBe(401);
  });
});
