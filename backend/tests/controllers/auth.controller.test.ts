import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockReq, mockRes } from '../helpers/http';

const bcrypt = vi.hoisted(() => ({
  compare: vi.fn(),
  hash: vi.fn().mockResolvedValue('hashed-password'),
}));

const User = vi.hoisted(() => ({
  findOne: vi.fn(),
  create: vi.fn(),
  findById: vi.fn(),
  findByIdAndUpdate: vi.fn(),
}));

vi.mock('bcryptjs', () => ({ default: bcrypt }));
vi.mock('../../src/models/User', () => ({ User }));

import { login, logout, me, refresh, registerWorker } from '../../src/controllers/auth.controller';

describe('auth controller', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = 'unit-test-access-secret-value-32ch';
    process.env.JWT_REFRESH_SECRET = 'unit-test-refresh-secret-value-32ch';
    process.env.ADMIN_EMAIL = 'admin@cafe.com';
    User.findOne.mockReset();
    User.create.mockReset();
    User.findById.mockReset();
    User.findByIdAndUpdate.mockReset();
    bcrypt.compare.mockReset();
  });

  describe('registerWorker', () => {
    it('rejects a short password', async () => {
      const res = mockRes();
      await registerWorker(mockReq({ body: { name: 'Sam', email: 'sam@cafe.com', password: 'short' } }), res);
      expect(res.statusCode).toBe(400);
    });

    it('rejects the reserved admin email', async () => {
      User.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
      const res = mockRes();
      await registerWorker(
        mockReq({ body: { name: 'Boss', email: 'admin@cafe.com', password: 'password1' } }),
        res
      );
      expect(res.statusCode).toBe(409);
      expect(User.create).not.toHaveBeenCalled();
    });

    it('creates a PENDING worker', async () => {
      User.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
      User.create.mockResolvedValue({});
      const res = mockRes();
      await registerWorker(
        mockReq({ body: { name: 'Sam Worker', email: 'sam@cafe.com', password: 'password1' } }),
        res
      );
      expect(res.statusCode).toBe(201);
      expect(User.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'sam@cafe.com',
          role: 'WORKER',
          status: 'PENDING',
        })
      );
    });
  });

  describe('login', () => {
    it('rejects an invalid email', async () => {
      const res = mockRes();
      await login(mockReq({ body: { email: 'not-an-email', password: 'password1' } }), res);
      expect(res.statusCode).toBe(400);
    });

    it('rejects unknown credentials', async () => {
      User.findOne.mockReturnValue({
        select: vi.fn().mockReturnValue({
          maxTimeMS: vi.fn().mockResolvedValue(null),
        }),
      });
      bcrypt.compare.mockResolvedValue(false);
      const res = mockRes();
      await login(mockReq({ body: { email: 'nobody@cafe.com', password: 'password1' } }), res);
      expect(res.statusCode).toBe(401);
    });

    it('returns PENDING when the worker is not approved yet', async () => {
      User.findOne.mockReturnValue({
        select: vi.fn().mockReturnValue({
          maxTimeMS: vi.fn().mockResolvedValue({
            _id: '507f1f77bcf86cd799439011',
            name: 'Sam',
            email: 'sam@cafe.com',
            role: 'WORKER',
            status: 'PENDING',
            passwordHash: 'hash',
          }),
        }),
      });
      bcrypt.compare.mockResolvedValue(true);
      const res = mockRes();
      await login(mockReq({ body: { email: 'sam@cafe.com', password: 'password1' } }), res);
      expect(res.statusCode).toBe(403);
      expect(res.body).toMatchObject({ code: 'PENDING' });
    });
  });

  describe('refresh', () => {
    it('rejects a missing refresh token', async () => {
      const res = mockRes();
      await refresh(mockReq({ body: {} }), res);
      expect(res.statusCode).toBe(401);
    });
  });

  describe('logout', () => {
    it('always confirms sign-out and clears cookies', async () => {
      const res = mockRes();
      await logout(mockReq({ body: {}, headers: {} }), res);
      expect(res.body).toEqual({ message: 'Signed out.' });
      expect(res.clearCookieCalls.map((item) => item.name)).toEqual(['ck_access', 'ck_refresh']);
    });
  });

  describe('me', () => {
    it('returns 401 when the user no longer exists', async () => {
      User.findById.mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue(null),
        }),
      });
      const res = mockRes();
      await me(mockReq({ user: { id: '507f1f77bcf86cd799439011', role: 'WORKER', email: 'w@c.com' } }), res);
      expect(res.statusCode).toBe(401);
    });
  });
});
