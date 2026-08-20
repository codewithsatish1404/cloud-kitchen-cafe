import { NextFunction, Request, Response, Router } from 'express';
import { adminBadges, analytics, listChecklists, listWorkers, resetAnalytics, resetChecklists, updateWorkerStatus } from '../controllers/admin.controller';
import { listPendingSales, reviewSale } from '../controllers/sales.controller';
import { requireAdmin, requireAuth } from '../middleware/auth';

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);
adminRouter.get('/workers', wrap(listWorkers));
adminRouter.patch('/workers/:id', wrap(updateWorkerStatus));
adminRouter.get('/analytics', wrap(analytics));
adminRouter.post('/analytics/reset', wrap(resetAnalytics));
adminRouter.get('/badges', wrap(adminBadges));
adminRouter.get('/checklists', wrap(listChecklists));
adminRouter.post('/checklists/reset', wrap(resetChecklists));
adminRouter.get('/sales', wrap(listPendingSales));
adminRouter.patch('/sales/:id', wrap(reviewSale));
