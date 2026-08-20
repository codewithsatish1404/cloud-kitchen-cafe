import { describe, expect, it } from 'vitest';
import { parseCookies, readCookie } from '../../src/utils/cookies';
import { mockReq } from '../helpers/http';

describe('cookie utilities', () => {
  it('parses cookie headers and decodes values', () => {
    const cookies = parseCookies('ck_access=abc.def; ck_refresh=xyz%2F1');
    expect(cookies.ck_access).toBe('abc.def');
    expect(cookies.ck_refresh).toBe('xyz/1');
  });

  it('returns an empty string when a cookie is missing', () => {
    expect(readCookie(mockReq({ headers: {} }), 'ck_access')).toBe('');
  });
});
