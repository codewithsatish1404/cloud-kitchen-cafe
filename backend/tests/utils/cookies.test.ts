import { describe, expect, it } from 'vitest';
import { parseCookies, readCookie, setAuthCookies } from '../../src/utils/cookies';
import { mockReq, mockRes } from '../helpers/http';

describe('cookie utilities', () => {
  it('parses cookie headers and decodes values', () => {
    const cookies = parseCookies('ck_access=abc.def; ck_refresh=xyz%2F1');
    expect(cookies.ck_access).toBe('abc.def');
    expect(cookies.ck_refresh).toBe('xyz/1');
  });

  it('returns an empty string when a cookie is missing', () => {
    expect(readCookie(mockReq({ headers: {} }), 'ck_access')).toBe('');
  });

  it('sets Partitioned SameSite=None cookies in production', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const res = mockRes();
      setAuthCookies(res, 'access-token', 'refresh-token');
      expect(res.cookieCalls).toHaveLength(2);
      for (const call of res.cookieCalls) {
        expect(call.options).toMatchObject({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/api',
          partitioned: true,
        });
      }
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});
