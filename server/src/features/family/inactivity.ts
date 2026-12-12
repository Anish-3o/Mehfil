import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import { inactivityLevel, silentDays } from '../../domain/inactivity';
import { t } from '../../i18n/messages';
import { Alert } from '../../models/Alert';
import { User, type UserDoc } from '../../models/User';
import { allowedFamily, familiesWithPlan } from '../billing/access';
import { familyMembers } from './members';

// Alerts when an elder has not written for days (levels in domain/inactivity.ts), and a
// short "back on Mehfil" note for the family once they write again.

/** Part of the morning job: alert the family of every elder who reached a new level. */
export async function runInactivityCheck(now = Date.now()) {
  const elders = await User.find({
    role: 'elder',
    step: 'done',
    familyId: { $exists: true, $ne: null },
    lastInboundAt: { $exists: true },
  });

  // Quiet-day alerts are a Family plan feature.
  const allowed = await familiesWithPlan(elders.map((e) => e.familyId));
  let alerted = 0;
  const results: NotifyResult[] = [];
  for (const elder of elders) {
    if (!allowedFamily(allowed, elder.familyId)) continue;
    const level = inactivityLevel(elder.lastInboundAt, now);
    if (level <= (elder.inactivityLevel ?? 0)) continue;

    const days = silentDays(elder.lastInboundAt!, now);
    const phone = `+${elder.waId}`;
    const sent: NotifyResult[] = [];
    for (const member of await familyMembers(elder, 'family')) {
      const text = t(languageOf(member), level === 1 ? 'inactiveAlert' : 'inactiveAlertWeek', {
        name: elder.name ?? '',
        days,
        phone,
      });
      sent.push(await notify(member, [{ text }], { name: 'mehfil_alert', summary: text }));
    }
    const counts = tally(sent);
    await Alert.create({
      waId: elder.waId,
      familyId: elder.familyId,
      kind: 'inactive',
      level,
      sent: counts.sent,
      templated: counts.templated,
      skipped: counts.skipped + counts.failed,
    });
    elder.inactivityLevel = level;
    await elder.save();
    alerted++;
    results.push(...sent);
  }
  return { elders: elders.length, alerted, ...tally(results) };
}

/**
 * Called when an elder who had gone quiet writes again: reset the level and tell the family
 * who were alerted. Never throws (a failed note must not stop the elder's own reply).
 */
export async function welcomeBack(elder: UserDoc): Promise<void> {
  try {
    elder.inactivityLevel = 0;
    await elder.save();
    for (const member of await familyMembers(elder, 'family')) {
      const text = t(languageOf(member), 'inactiveBack', { name: elder.name ?? '' });
      await notify(member, [{ text }], { name: 'mehfil_update', summary: text });
    }
  } catch (err) {
    console.error(`Could not send the "back on Mehfil" note for ${elder.waId}:`, err);
  }
}
