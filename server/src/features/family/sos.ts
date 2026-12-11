import type { Reply } from '../../bot/reply';
import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import { t, type Language } from '../../i18n/messages';
import { Alert } from '../../models/Alert';
import type { UserDoc } from '../../models/User';
import { familyMembers } from './members';

// SOS: "वाचवा", "बचाओ", "SOS" or "emergency" alerts everyone in the family at once,
// with the person's number so they can call. The reply always points to 112 as well:
// a WhatsApp message is no substitute for emergency services.

export async function sendSos(user: UserDoc, language: Language): Promise<Reply[]> {
  const family = await familyMembers(user);
  const phone = `+${user.waId}`;

  const results: NotifyResult[] = [];
  for (const member of family) {
    const lang = languageOf(member);
    const alert = t(lang, 'sosAlert', { name: user.name ?? '', phone });
    results.push(await notify(member, [{ text: alert }], { name: 'mehfil_alert', summary: alert }));
  }
  const counts = tally(results);
  await Alert.create({
    waId: user.waId,
    familyId: user.familyId,
    kind: 'sos',
    sent: counts.sent,
    templated: counts.templated,
    skipped: counts.skipped + counts.failed,
  });

  const reached = counts.sent + counts.templated;
  const key = family.length === 0 ? 'sosNoFamily' : reached > 0 ? 'sosSent' : 'sosNotReached';
  return [{ text: t(language, key, { count: reached }), speak: true }];
}
