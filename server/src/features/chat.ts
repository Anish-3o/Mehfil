import { companionReply } from '../ai/companion';
import type { Reply } from '../bot/reply';
import { env } from '../config/env';
import { t, type Language } from '../i18n/messages';
import { DailyActivity } from '../models/DailyActivity';
import { ChatTurn } from '../models/ChatTurn';
import { MoodNote } from '../models/MoodNote';
import type { UserDoc } from '../models/User';
import { istDay } from '../utils/istDate';

// Friendly chat with memory of the last few messages, plus the quiet mood check.

const HISTORY_TURNS = 10;

export async function chat(user: UserDoc, text: string, language: Language): Promise<Reply[]> {
  // A daily limit on AI replies keeps the cost per person predictable (MEHFIL_PLAN.md, costs).
  const today = await DailyActivity.findOneAndUpdate(
    { waId: user.waId, day: istDay().key },
    { $inc: { aiReplies: 1 } },
    { upsert: true, new: true },
  );
  if ((today?.aiReplies ?? 0) > env.DAILY_AI_LIMIT) {
    return [
      {
        text: t(language, 'aiLimit'),
        buttons: [
          { id: 'cmd:kodi', title: t(language, 'menuKodi') },
          { id: 'cmd:mhani', title: t(language, 'menuMhani') },
        ],
        speak: true,
      },
    ];
  }

  const recent = await ChatTurn.find({ waId: user.waId })
    .sort({ createdAt: -1 })
    .limit(HISTORY_TURNS)
    .lean();
  const history = recent.reverse().map((turn) => ({ role: turn.role, text: turn.text }));

  const result = await companionReply({
    language,
    person: { name: user.name, role: user.role },
    history,
    text,
  });

  // Separate timestamps keep the pair in the right order when read back.
  const now = Date.now();
  await ChatTurn.create([
    { waId: user.waId, role: 'user', text, createdAt: new Date(now) },
    { waId: user.waId, role: 'assistant', text: result.reply, createdAt: new Date(now + 1) },
  ]);

  // Mood notes are for elders: they feed the family's evening summary (Stage 2).
  if (user.role === 'elder' && result.mood) {
    await MoodNote.create({
      waId: user.waId,
      familyId: user.familyId,
      mood: result.mood,
      concern: result.concern,
      note: result.note || undefined,
    });
  }

  return [{ text: result.reply, speak: true }];
}
