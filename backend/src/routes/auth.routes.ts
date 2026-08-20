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

export const authRouter = Router();
authRouter.post('/register', wrap(registerWorker));
authRouter.post('/login', wrap(login));
authRouter.post('/refresh', wrap(refresh));
authRouter.post('/logout', wrap(logout));
authRouter.get('/me', requireAuth, wrap(me));
authRouter.post('/change-password', ...passwordGate, requireAuth, requireAdmin, wrap(changePassword));
