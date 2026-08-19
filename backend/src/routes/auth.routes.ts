import { NextFunction, Request, Response, Router } from 'express';
import { login, logout, me, refresh, registerWorker } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

export const authRouter = Router();
authRouter.post('/register', wrap(registerWorker));
authRouter.post('/login', wrap(login));
authRouter.post('/refresh', wrap(refresh));
authRouter.post('/logout', requireAuth, wrap(logout));
authRouter.get('/me', requireAuth, wrap(me));
