import { Router, type Request, type Response } from 'express';
import { runBirthdays } from '../features/family/birthday';
import { runInactivityCheck } from '../features/family/inactivity';
import { runEveningPulse } from '../features/family/pulse';
import { runWeeklyQuestion } from '../features/family/question';
import { runUkhaneAward } from '../features/family/ukhaneVotes';
import { runDailyRiddle } from '../features/games/dailyRiddle';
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

/** Runs one part of a job; if it fails, the other parts still run and the error is reported. */
async function part<T extends object>(
  name: string,
  run: () => Promise<T>,
): Promise<T | { error: string }> {
  try {
    return await run();
  } catch (err) {
    console.error(`Cron part "${name}" failed:`, err);
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

// Every morning: birthdays, the riddle of the day, and alerts about elders gone quiet.
cronRouter.all(
  '/morning',
  job(async () => ({
    birthdays: await part('birthdays', () => runBirthdays()),
    riddle: await part('riddle', () => runDailyRiddle()),
    inactivity: await part('inactivity', () => runInactivityCheck()),
  })),
);
// Every evening: the Family Pulse card about each elder, to their family.
cronRouter.all(
  '/evening',
  job(() => runEveningPulse()),
);
// Every Sunday morning: the family question, to each elder, and the best ukhana of the week.
cronRouter.all(
  '/weekly',
  job(async () => ({
    ...(await runWeeklyQuestion()),
    ukhane: await part('ukhane', () => runUkhaneAward()),
  })),
);
