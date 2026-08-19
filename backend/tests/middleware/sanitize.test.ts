import { describe, expect, it, vi } from 'vitest';
import { noStore, sanitizeBody } from '../../src/middleware/sanitize';
import { mockReq, mockRes } from '../helpers/http';

describe('sanitize middleware', () => {
  it('strips Mongo operator keys from the body', () => {
    const req = mockReq({
      body: {
        email: 'worker@cafe.com',
        $gt: '',
        'user.name': 'hack',
        nested: { $ne: 1, qty: 2 },
      },
    });
    const next = vi.fn();

    sanitizeBody(req, mockRes(), next);

    expect(req.body).toEqual({
      email: 'worker@cafe.com',
      nested: { qty: 2 },
    });
    expect(next).toHaveBeenCalledOnce();
  });

  it('leaves a missing body alone', () => {
    const req = mockReq({ body: undefined });
    const next = vi.fn();
    sanitizeBody(req, mockRes(), next);
    expect(next).toHaveBeenCalledOnce();
  });

  it('sets no-store cache headers', () => {
    const res = mockRes();
    const next = vi.fn();
    noStore(mockReq(), res, next);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.headers.Pragma).toBe('no-cache');
    expect(next).toHaveBeenCalledOnce();
  });
});
