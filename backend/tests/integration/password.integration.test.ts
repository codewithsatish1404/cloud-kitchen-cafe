import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { User } from '../../src/models/User';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  WORKER_PASSWORD,
  auth,
  getApp,
  login,
  loginAdmin,
  registerAndApproveWorker,
  resetFixtures,
  startIntegrationApp,
  stopIntegrationApp,
} from './harness';

const NEW_PASSWORD = 'NewCafePass2@';

describe('Admin password change', () => {
  beforeAll(async () => {
    await startIntegrationApp();
  });

  afterAll(async () => {
    await stopIntegrationApp();
  });

  beforeEach(async () => {
    await resetFixtures();
  });

  it('rejects unauthenticated change-password requests', async () => {
    const res = await request(getApp())
      .post('/api/auth/change-password')
      .send({ currentPassword: ADMIN_PASSWORD, newPassword: NEW_PASSWORD });
    expect(res.status).toBe(401);
  });

  it('rejects a worker from the admin change-password API', async () => {
    const worker = await registerAndApproveWorker(`pwd-worker-${Date.now()}@cafe.test`);
    const res = await request(getApp())
      .post('/api/auth/change-password')
      .set(auth(worker))
      .send({ currentPassword: WORKER_PASSWORD, newPassword: NEW_PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.password).toBeUndefined();
    expect(res.body.passwordHash).toBeUndefined();
  });

  it('rejects an incorrect current password', async () => {
    const admin = await loginAdmin();
    const res = await request(getApp())
      .post('/api/auth/change-password')
      .set(auth(admin))
      .send({ currentPassword: 'WrongPass1!', newPassword: NEW_PASSWORD });
    expect(res.status).toBe(401);
  });

  it('rejects a weak new password', async () => {
    const admin = await loginAdmin();
    const res = await request(getApp())
      .post('/api/auth/change-password')
      .set(auth(admin))
      .send({ currentPassword: ADMIN_PASSWORD, newPassword: 'weak' });
    expect(res.status).toBe(400);
  });

  it('changes the password, revokes refresh sessions, and requires a new login', async () => {
    const admin = await loginAdmin();
    const changed = await request(getApp())
      .post('/api/auth/change-password')
      .set(auth(admin))
      .send({ currentPassword: ADMIN_PASSWORD, newPassword: NEW_PASSWORD });
    expect(changed.status).toBe(200);
    expect(changed.body.message).toMatch(/log in again/i);
    expect(changed.body.password).toBeUndefined();
    expect(changed.body.passwordHash).toBeUndefined();
    expect(changed.body.accessToken).toBeUndefined();
    expect(changed.body.refreshToken).toBeUndefined();

    const user = await User.findOne({ email: ADMIN_EMAIL });
    expect(user?.refreshTokens).toEqual([]);
    expect(await bcrypt.compare(NEW_PASSWORD, user?.passwordHash ?? '')).toBe(true);

    const setCookie = changed.headers['set-cookie'] ?? [];
    const cookieHeader = Array.isArray(setCookie) ? setCookie.join('\n') : String(setCookie);
    expect(cookieHeader).toMatch(/ck_access=/);
    expect(cookieHeader).toMatch(/ck_refresh=/);

    const staleRefresh = await request(getApp()).post('/api/auth/refresh').set(auth(admin)).send({});
    expect(staleRefresh.status).toBe(401);

    const oldLogin = await request(getApp())
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    expect(oldLogin.status).toBe(401);

    const next = await login(ADMIN_EMAIL, NEW_PASSWORD);
    expect(next.user.email).toBe(ADMIN_EMAIL);
  });
});
