import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  WORKER_PASSWORD,
  auth,
  cookieHeader,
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

  it('POST /api/auth/login verifies password and sets HttpOnly cookies for admin', async () => {
    const res = await request(getApp()).post('/api/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.user.status).toBe('ACTIVE');
    expect(res.body.accessToken).toBeUndefined();
    expect(res.body.refreshToken).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();

    const setCookie = res.headers['set-cookie'] ?? [];
    const serialized = Array.isArray(setCookie) ? setCookie.join('\n') : String(setCookie);
    expect(serialized).toMatch(/ck_access=/);
    expect(serialized).toMatch(/ck_refresh=/);
    expect(serialized).toMatch(/HttpOnly/i);
    expect(serialized).not.toMatch(/password/i);
  });

  it('sets Partitioned cross-site cookies when NODE_ENV is production', async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const res = await request(getApp()).post('/api/auth/login').send({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      });
      expect(res.status).toBe(200);
      const setCookie = res.headers['set-cookie'] ?? [];
      const serialized = Array.isArray(setCookie) ? setCookie.join('\n') : String(setCookie);
      expect(serialized).toMatch(/SameSite=None/i);
      expect(serialized).toMatch(/Secure/i);
      expect(serialized).toMatch(/Partitioned/i);
    } finally {
      process.env.NODE_ENV = previous;
    }
  });

  it('POST /api/auth/login rejects a wrong password', async () => {
    const res = await request(getApp()).post('/api/auth/login').send({
      email: ADMIN_EMAIL,
      password: 'wrong-password',
    });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password.');
  });

  it('POST /api/auth/login stays public even with an invalid access cookie', async () => {
    const res = await request(getApp())
      .post('/api/auth/login')
      .set('Cookie', 'ck_access=not-a-jwt; ck_refresh=also-invalid')
      .send({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.message).toBeUndefined();

    const setCookie = res.headers['set-cookie'] ?? [];
    const serialized = Array.isArray(setCookie) ? setCookie.join('\n') : String(setCookie);
    expect(serialized).toMatch(/ck_access=/);
    expect(serialized).toMatch(/ck_refresh=/);
    expect(serialized).toMatch(/HttpOnly/i);
  });

  it('GET /api/auth/me uses the access cookie and loads the user from MongoDB', async () => {
    const session = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
    const res = await request(getApp()).get('/api/auth/me').set(auth(session));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(ADMIN_EMAIL);
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('GET /api/auth/me rejects a missing token', async () => {
    const res = await request(getApp()).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Please sign in to continue.');
  });

  it('POST /api/auth/refresh rotates the refresh cookie', async () => {
    const session = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
    const res = await request(getApp()).post('/api/auth/refresh').set(auth(session)).send({});
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(ADMIN_EMAIL);
    expect(res.body.accessToken).toBeUndefined();
    expect(res.body.refreshToken).toBeUndefined();

    const reused = await request(getApp()).post('/api/auth/refresh').set(auth(session)).send({});
    expect(reused.status).toBe(401);

    const rotated = await request(getApp())
      .post('/api/auth/refresh')
      .set({ Cookie: cookieHeader(res) })
      .send({});
    expect(rotated.status).toBe(200);
  });

  it('POST /api/auth/logout removes the refresh token and clears cookies', async () => {
    const session = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
    const res = await request(getApp()).post('/api/auth/logout').set(auth(session)).send({});
    expect(res.status).toBe(200);

    const refreshRes = await request(getApp()).post('/api/auth/refresh').set(auth(session)).send({});
    expect(refreshRes.status).toBe(401);
  });
});
