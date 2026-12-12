import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { adminRouter } from './routes/admin.routes';
import { cronRouter } from './routes/cron.routes';
import { healthRouter } from './routes/health.routes';
import { paymentsRouter } from './routes/payments.routes';
import { webhookRouter } from './routes/webhook.routes';

// Builds the Express app without starting it, so tests can use it directly.
export function createApp() {
  const app = express();

  if (process.env.VERCEL) app.set('trust proxy', 1);

  app.use(helmet());
  if (env.NODE_ENV === 'development') app.use(morgan('dev'));

  // The webhook is mounted BEFORE express.json(): it needs the exact raw bytes Meta sent,
  // because the signature is calculated over them. Re-serialised JSON would not match.
  app.use('/api/webhook', webhookRouter);
  app.use('/api/payments', paymentsRouter); // Razorpay signs its raw bytes too

  app.use(express.json({ limit: '1mb' }));
  app.use('/api/health', healthRouter);
  app.use('/api/cron', cronRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
