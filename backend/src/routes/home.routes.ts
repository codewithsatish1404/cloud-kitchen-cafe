import { NextFunction, Request, Response, Router } from 'express';
import { homeSnapshot } from '../controllers/home.controller';

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

export const homeRouter = Router();
homeRouter.get('/snapshot', wrap(homeSnapshot));
