import compression from 'compression';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { apiLimiter, authLimiter, testApiLimiter } from './middleware/rateLimit';
import { noStore, sanitizeBody } from './middleware/sanitize';
import { adminRouter } from './routes/admin.routes';
import { protectedAuthRouter, publicAuthRouter } from './routes/auth.routes';
import { homeRouter } from './routes/home.routes';
import { kitchenRouter } from './routes/kitchen.routes';
import { recipesRouter } from './routes/recipes.routes';
import { salesRouter } from './routes/sales.routes';

export function createApp() {
  const app = express();
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:4200';

  app.disable('x-powered-by');
  app.set('etag', 'strong');
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts: process.env.NODE_ENV === 'production',
    })
  );
  app.use(compression({ threshold: 1024 }));
  app.use(
    cors({
      origin: clientUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control'],
      maxAge: 600,
    })
  );
  app.use((req, res, next) => {
    const isRecipeWrite =
      req.path.startsWith('/api/recipes') && (req.method === 'POST' || req.method === 'PUT');
    express.json({ limit: isRecipeWrite ? '8mb' : '100kb' })(req, res, next);
  });
  app.use(sanitizeBody);

  const tightRateLimit = process.env.TEST_RATE_LIMIT === 'true';
  if (tightRateLimit) {
    app.use('/api', testApiLimiter);
  } else if (!process.env.VITEST) {
    app.use('/api', apiLimiter);
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  if (tightRateLimit) {
    app.use('/api/auth', testApiLimiter, noStore);
  } else if (!process.env.VITEST) {
    app.use('/api/auth', authLimiter, noStore);
  } else {
    app.use('/api/auth', noStore);
  }
  app.use('/api/auth', publicAuthRouter);
  app.use('/api/auth', protectedAuthRouter);
  app.use('/api/home', homeRouter);
  app.use('/api/admin', noStore, adminRouter);
  app.use('/api/sales', noStore, salesRouter);
  app.use('/api/recipes', recipesRouter);
  app.use('/api/kitchen', kitchenRouter);

  app.use((_req, res) => {
    res.status(404).json({ message: 'Not found' });
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (process.env.NODE_ENV !== 'production') {
      console.error(error);
    }
    res.status(500).json({ message: 'Server error' });
  });

  return app;
}
