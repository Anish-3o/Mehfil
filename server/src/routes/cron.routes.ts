import { Router, type Request, type Response } from 'express';
import { runRenewalReminders } from '../features/billing/subscribe';
import { runReminders } from '../features/care/reminders';
import { runBirthdays } from '../features/family/birthday';
import { runFestivals } from '../features/family/festivals';
import { runYearReview } from '../features/family/yearReview';
import { runInactivityCheck } from '../features/family/inactivity';
import { runEveningPulse } from '../features/family/pulse';
import { runWeeklyQuestion } from '../features/family/question';
import { runUkhaneAward } from '../features/family/ukhaneVotes';
import { runDailyRiddle } from '../features/games/dailyRiddle';
import { runFeedbackAsks } from '../features/pilot/feedback';
import { sendReportToAdmins } from '../features/pilot/report';
import { runVoicePrompt } from '../features/voice';
import { runCapsules } from '../features/voice/capsule';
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

// Every morning: birthdays, time capsules that open today, a festival greeting (on festivals), the Year in
// Review (on 31 December), the riddle of the day (and on
// Wednesdays the "share your voice" nudge), alerts about elders gone quiet, and the pilot
// feedback question for people at 1 or 3 weeks, and (with payments on) plans ending soon.
cronRouter.all(
  '/morning',
  job(async () => ({
    birthdays: await part('birthdays', () => runBirthdays()),
    capsules: await part('capsules', () => runCapsules()),
    festival: await part('festival', () => runFestivals()),
    yearReview: await part('yearReview', () => runYearReview()),
    riddle: await part('riddle', () => runDailyRiddle()),
    voicePrompt: await part('voicePrompt', () => runVoicePrompt()),
    inactivity: await part('inactivity', () => runInactivityCheck()),
    feedback: await part('feedback', () => runFeedbackAsks()),
    renewals: await part('renewals', () => runRenewalReminders()),
  })),
);
// Every 15 minutes (from an outside scheduler such as cron-job.org; Vercel's Hobby plan runs
// crons only once a day): medicine reminders that are due, and missed ones to family.
cronRouter.all(
  '/reminders',
  job(() => runReminders()),
);
// Every evening: the Family Pulse card about each elder, to their family.
cronRouter.all(
  '/evening',
  job(() => runEveningPulse()),
);
// Every Sunday morning: the family question, to each elder, the best ukhana of the week, and
// the pilot report to the pilot team.
cronRouter.all(
  '/weekly',
  job(async () => ({
    ...(await runWeeklyQuestion()),
    ukhane: await part('ukhane', () => runUkhaneAward()),
    report: await part('report', () => sendReportToAdmins()),
  })),
);
