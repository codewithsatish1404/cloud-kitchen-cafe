import type { AuthPayload } from './middleware/auth';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: AuthPayload['role'];
        email: string;
      };
    }
  }
}

export {};
