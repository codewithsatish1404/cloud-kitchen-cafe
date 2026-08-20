import { NextFunction, Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { User } from '../models/User';
import { ACCESS_COOKIE, readCookie } from '../utils/cookies';

export interface AuthPayload {
  sub: string;
  role: 'ADMIN' | 'WORKER';
  email: string;
}

function accessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET is not set');
  }
  return secret;
}

export function signAccessToken(payload: AuthPayload): string {
  return jwt.sign(payload, accessSecret(), {
    algorithm: 'HS256',
    expiresIn: (process.env.JWT_ACCESS_EXPIRES || '15m') as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AuthPayload {
  return jwt.verify(token, accessSecret(), {
    algorithms: ['HS256'],
    clockTolerance: 5,
  }) as AuthPayload;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  const bearer = header?.startsWith('Bearer ') ? header.slice(7) : '';
  const token = readCookie(req, ACCESS_COOKIE) || bearer;

  if (!token) {
    res.status(401).json({ message: 'Please sign in to continue.' });
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select('role status email').lean().maxTimeMS(4000);
    if (!user || user.status !== 'ACTIVE') {
      res.status(401).json({ message: 'Please sign in to continue.' });
      return;
    }

    req.user = { id: String(user._id), role: user.role as AuthPayload['role'], email: user.email };
    next();
  } catch {
    res.status(401).json({ message: 'Please sign in to continue.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ message: 'Admin access required.' });
    return;
  }
  next();
}
