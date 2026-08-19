import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  hashToken,
  isValidEmail,
  signRefreshToken,
  verifyRefreshToken,
} from '../../src/utils/tokens';
import { signAccessToken, verifyAccessToken } from '../../src/middleware/auth';

describe('token utilities', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = 'unit-test-access-secret-value-32ch';
    process.env.JWT_REFRESH_SECRET = 'unit-test-refresh-secret-value-32ch';
    process.env.JWT_ACCESS_EXPIRES = '15m';
    process.env.JWT_REFRESH_EXPIRES = '7d';
  });

  describe('isValidEmail', () => {
    it('accepts a normal email', () => {
      expect(isValidEmail('worker@cafe.com')).toBe(true);
    });

    it('rejects missing domain', () => {
      expect(isValidEmail('worker@')).toBe(false);
    });

    it('rejects text without @', () => {
      expect(isValidEmail('worker.cafe.com')).toBe(false);
    });
  });

  describe('hashToken', () => {
    it('returns a stable sha256 hex digest', () => {
      const first = hashToken('refresh-token');
      const second = hashToken('refresh-token');
      expect(first).toBe(second);
      expect(first).toMatch(/^[a-f0-9]{64}$/);
    });

    it('changes when the token changes', () => {
      expect(hashToken('a')).not.toBe(hashToken('b'));
    });
  });

  describe('access JWT', () => {
    it('signs and verifies an access token', () => {
      const token = signAccessToken({
        sub: '507f1f77bcf86cd799439011',
        role: 'WORKER',
        email: 'worker@cafe.com',
      });
      const payload = verifyAccessToken(token);
      expect(payload.sub).toBe('507f1f77bcf86cd799439011');
      expect(payload.role).toBe('WORKER');
    });

    it('rejects a token signed with the wrong secret', () => {
      const token = jwt.sign({ sub: '1', role: 'WORKER', email: 'a@b.c' }, 'other-secret', {
        algorithm: 'HS256',
      });
      expect(() => verifyAccessToken(token)).toThrow();
    });
  });

  describe('refresh JWT', () => {
    it('issues a unique refresh token even in the same second', () => {
      const first = signRefreshToken('507f1f77bcf86cd799439011');
      const second = signRefreshToken('507f1f77bcf86cd799439011');
      expect(first).not.toBe(second);
    });

    it('rejects a token with a non-refresh type', () => {
      const token = jwt.sign(
        { sub: '507f1f77bcf86cd799439011', type: 'access' },
        process.env.JWT_REFRESH_SECRET as string,
        { algorithm: 'HS256' }
      );
      expect(() => verifyRefreshToken(token)).toThrow('Invalid token type');
    });

    it('throws when the refresh secret is missing', () => {
      delete process.env.JWT_REFRESH_SECRET;
      expect(() => signRefreshToken('1')).toThrow('JWT_REFRESH_SECRET is not set');
    });
  });
});
