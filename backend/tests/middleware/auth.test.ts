import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockReq, mockRes } from '../helpers/http';

const { findById } = vi.hoisted(() => ({
  findById: vi.fn(),
}));

vi.mock('../../src/models/User', () => ({
  User: { findById },
}));

import { requireAdmin, requireAuth, signAccessToken } from '../../src/middleware/auth';

describe('auth middleware', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = 'unit-test-access-secret-value-32ch';
    process.env.JWT_ACCESS_EXPIRES = '15m';
    findById.mockReset();
  });

  function activeUserChain(user: { _id: string; role: string; status: string; email: string }) {
    findById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockReturnValue({
          maxTimeMS: vi.fn().mockResolvedValue(user),
        }),
      }),
    });
  }

  it('rejects a request with no bearer token', async () => {
    const res = mockRes();
    const next = vi.fn();
    await requireAuth(mockReq({ headers: {} }), res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts an access token from the ck_access cookie', async () => {
    const token = signAccessToken({
      sub: '507f1f77bcf86cd799439011',
      role: 'WORKER',
      email: 'worker@cafe.com',
    });
    activeUserChain({
      _id: '507f1f77bcf86cd799439011',
      role: 'WORKER',
      status: 'ACTIVE',
      email: 'worker@cafe.com',
    });
    const req = mockReq({ headers: { cookie: `ck_access=${token}` } });
    const next = vi.fn();
    await requireAuth(req, mockRes(), next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.user?.role).toBe('WORKER');
  });

  it('rejects an invalid token', async () => {
    const res = mockRes();
    await requireAuth(mockReq({ headers: { authorization: 'Bearer not-a-jwt' } }), res, vi.fn());
    expect(res.statusCode).toBe(401);
  });

  it('loads an ACTIVE user and continues', async () => {
    const token = signAccessToken({
      sub: '507f1f77bcf86cd799439011',
      role: 'WORKER',
      email: 'worker@cafe.com',
    });
    activeUserChain({
      _id: '507f1f77bcf86cd799439011',
      role: 'WORKER',
      status: 'ACTIVE',
      email: 'worker@cafe.com',
    });
    const req = mockReq({ headers: { authorization: `Bearer ${token}` } });
    const next = vi.fn();
    await requireAuth(req, mockRes(), next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.user?.role).toBe('WORKER');
  });

  it('rejects a PENDING user even with a valid JWT', async () => {
    const token = signAccessToken({
      sub: '507f1f77bcf86cd799439011',
      role: 'WORKER',
      email: 'worker@cafe.com',
    });
    activeUserChain({
      _id: '507f1f77bcf86cd799439011',
      role: 'WORKER',
      status: 'PENDING',
      email: 'worker@cafe.com',
    });
    const res = mockRes();
    await requireAuth(mockReq({ headers: { authorization: `Bearer ${token}` } }), res, vi.fn());
    expect(res.statusCode).toBe(401);
  });

  it('requireAdmin allows only ADMIN', () => {
    const res = mockRes();
    const next = vi.fn();
    requireAdmin(mockReq({ user: { id: '1', role: 'WORKER', email: 'w@c.com' } }), res, next);
    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();

    const adminNext = vi.fn();
    requireAdmin(mockReq({ user: { id: '1', role: 'ADMIN', email: 'a@c.com' } }), mockRes(), adminNext);
    expect(adminNext).toHaveBeenCalledOnce();
  });
});
