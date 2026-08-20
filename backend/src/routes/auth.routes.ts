import { NextFunction, Request, Response, Router } from 'express';
import { login, logout, me, refresh, registerWorker } from '../controllers/auth.controller';
import { changePassword } from '../controllers/password.controller';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { passwordLimiter } from '../middleware/rateLimit';

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

const passwordGate = process.env.VITEST ? [] : [passwordLimiter];

export const publicAuthRouter = Router();
publicAuthRouter.post('/register', wrap(registerWorker));
publicAuthRouter.post('/login', wrap(login));
publicAuthRouter.post('/refresh', wrap(refresh));
publicAuthRouter.post('/logout', wrap(logout));

export const protectedAuthRouter = Router();
protectedAuthRouter.get('/me', requireAuth, wrap(me));
protectedAuthRouter.post(
  '/change-password',
  ...passwordGate,
  requireAuth,
  requireAdmin,
  wrap(changePassword)
);
