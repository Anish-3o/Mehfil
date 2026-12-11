import type { Reply } from '../../bot/reply';
import { languageOf, notify } from '../../bot/notify';
import { t, type Language } from '../../i18n/messages';
import { User, type UserDoc } from '../../models/User';
import { familyMembers, names } from './members';

// Messages between family members, through Mehfil: "💌 Send good-night to Aai", or
// "Message family". The person taps a button, then their next message (typed or a voice
// note) is passed on, with the recording itself when it was a voice note.

const RELAY_MS = 60 * 60 * 1000; // the next message within an hour

export function relayActive(user: UserDoc, now = Date.now()): boolean {
  return Boolean(user.relay?.to?.length && user.relay.until && user.relay.until.getTime() > now);
}

async function startRelay(user: UserDoc, targets: UserDoc[], language: Language): Promise<Reply[]> {
  if (targets.length === 0) return [{ text: t(language, 'relayNoOne') }];
  user.set('relay', { to: targets.map((p) => p.waId), until: new Date(Date.now() + RELAY_MS) });
  await user.save();
  return [
    {
      text: t(language, 'relayAsk', { names: names(targets) }),
      buttons: [{ id: 'relay:cancel', title: t(language, 'btnCancel') }],
      speak: true,
    },
  ];
}

/** "Message family" from the menu: elders write to everyone, family members to the elders. */
export async function messageFamily(user: UserDoc, language: Language): Promise<Reply[]> {
  const targets = await familyMembers(user, user.role === 'elder' ? undefined : 'elder');
  return startRelay(user, targets, language);
}

/** A "relay:<waId>" button (from the evening card or a shared story), or "relay:cancel". */
export async function relayButton(
  user: UserDoc,
  buttonId: string,
  language: Language,
): Promise<Reply[] | null> {
  if (!buttonId.startsWith('relay:')) return null;
  const target = buttonId.slice('relay:'.length);
  if (target === 'cancel') {
    user.set('relay', undefined);
    await user.save();
    return [{ text: t(language, 'relayCancelled') }];
  }
  if (!user.familyId) return null;
  // Only someone in the same family can be messaged.
  const person = await User.findOne({ waId: target, familyId: user.familyId, step: 'done' });
  return person ? startRelay(user, [person], language) : null;
}

/** Passes the message on and tells the sender who got it. */
export async function deliverRelay(
  user: UserDoc,
  message: { text: string; voice?: { data: Buffer; mimeType: string } },
  language: Language,
): Promise<Reply[]> {
  const to = user.relay?.to ?? [];
  user.set('relay', undefined);
  await user.save();
  const targets = await User.find({ waId: { $in: to }, familyId: user.familyId, step: 'done' });

  const reached: UserDoc[] = [];
  const missed: UserDoc[] = [];
  for (const target of targets) {
    const lang = languageOf(target);
    const result = await notify(
      target,
      [
        {
          text: t(lang, 'relayMessage', { from: user.name ?? '', text: message.text }),
          buttons: [{ id: `relay:${user.waId}`, title: t(lang, 'btnReplyTo') }],
          audio: message.voice,
        },
      ],
      {
        name: 'mehfil_update',
        summary: t(lang, 'relaySummary', { from: user.name ?? '', text: message.text }),
      },
    );
    (result === 'sent' || result === 'templated' ? reached : missed).push(target);
  }

  const replies: Reply[] = [];
  if (reached.length)
    replies.push({ text: t(language, 'relaySent', { names: names(reached) }), speak: true });
  if (missed.length)
    replies.push({ text: t(language, 'relayMissed', { names: names(missed) }), speak: true });
  return replies.length ? replies : [{ text: t(language, 'relayNoOne') }];
}
