import crypto from 'crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signRefreshToken(userId: string): string {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    throw new Error('JWT_REFRESH_SECRET is not set');
  }

  return jwt.sign({ sub: userId, type: 'refresh', jti: crypto.randomUUID() }, secret, {
    algorithm: 'HS256',
    expiresIn: (process.env.JWT_REFRESH_EXPIRES || '7d') as SignOptions['expiresIn'],
  });
}

export function verifyRefreshToken(token: string): { sub: string } {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    throw new Error('JWT_REFRESH_SECRET is not set');
  }

  const payload = jwt.verify(token, secret, {
    algorithms: ['HS256'],
    clockTolerance: 5,
  }) as { sub: string; type?: string };
  if (payload.type && payload.type !== 'refresh') {
    throw new Error('Invalid token type');
  }
  return payload;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
