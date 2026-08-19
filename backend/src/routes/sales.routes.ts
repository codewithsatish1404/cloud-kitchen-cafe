import { NextFunction, Request, Response, Router } from 'express';
import { submitSale } from '../controllers/sales.controller';
import { requireAuth } from '../middleware/auth';

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

export const salesRouter = Router();
salesRouter.post('/', requireAuth, wrap(submitSale));
