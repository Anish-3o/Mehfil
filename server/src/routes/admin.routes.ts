import { Router } from 'express';
import { pilotReport } from '../features/pilot/report';
import { cronAuth } from '../middleware/cronAuth';

// For the pilot team: the pilot report as JSON, e.g. for a spreadsheet.
//   curl -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/admin/report
// Uses the same secret as the scheduled jobs.

export const adminRouter = Router();
adminRouter.use(cronAuth);

adminRouter.get('/report', async (_req, res) => {
  res.json(await pilotReport());
});
