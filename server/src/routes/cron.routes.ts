import { Router, type Request, type Response } from 'express';
import { runEveningPulse } from '../features/family/pulse';
import { runWeeklyQuestion } from '../features/family/question';
import { cronAuth } from '../middleware/cronAuth';

// Scheduled jobs. Vercel Cron calls them with GET (schedules in /vercel.json); other
// schedulers such as cron-job.org may use POST. Both need the CRON_SECRET bearer token.
// Each answers with a short summary: how many people got the message, by template, or not.

export const cronRouter = Router();
cronRouter.use(cronAuth);

const job = (run: () => Promise<object>) => async (_req: Request, res: Response) => {
  const started = Date.now();
  const summary = await run();
  console.log(`Cron ${_req.path} done in ${Date.now() - started} ms:`, summary);
  res.json({ ok: true, ...summary });
};

// Every evening: the Family Pulse card about each elder, to their family.
cronRouter.all(
  '/evening',
  job(() => runEveningPulse()),
);
// Every Sunday morning: the family question, to each elder.
cronRouter.all(
  '/weekly',
  job(() => runWeeklyQuestion()),
);
