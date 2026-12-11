import { Router } from 'express';
import mongoose from 'mongoose';

export const healthRouter = Router();

// Used by hosting platforms (and you) to check the API is alive.
healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'mehfil-api',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});
