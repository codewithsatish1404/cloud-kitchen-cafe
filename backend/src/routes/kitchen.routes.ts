import { NextFunction, Request, Response, Router } from 'express';
import { listKitchenMethods, submitChecklist } from '../controllers/kitchen.controller';
import { requireAuth } from '../middleware/auth';

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

export const kitchenRouter = Router();
kitchenRouter.get('/methods', requireAuth, wrap(listKitchenMethods));
kitchenRouter.post('/checklists', requireAuth, wrap(submitChecklist));
