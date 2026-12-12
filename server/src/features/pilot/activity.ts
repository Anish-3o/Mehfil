import { DailyActivity } from '../../models/DailyActivity';
import type { UserDoc } from '../../models/User';
import { istDay } from '../../utils/istDate';

/**
 * Counts one incoming message in today's activity row for this person. Never throws:
 * counting must not stop the reply.
 */
export async function recordActivity(user: UserDoc, voice: boolean, now = Date.now()) {
  try {
    await DailyActivity.updateOne(
      { waId: user.waId, day: istDay(now).key },
      {
        $inc: { messages: 1, voice: voice ? 1 : 0 },
        ...(user.role ? { $set: { role: user.role } } : {}),
      },
      { upsert: true },
    );
  } catch (err) {
    console.error(`Could not record activity for ${user.waId}:`, err);
  }
}
