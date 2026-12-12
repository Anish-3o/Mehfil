import type { HydratedDocument, InferSchemaType, Types } from 'mongoose';
import { isSarvamConfigured, synthesize } from '../../ai/sarvam';
import type { Reply } from '../../bot/reply';
import { languageOf, notify, tally, type NotifyResult } from '../../bot/notify';
import { env } from '../../config/env';
import { t, type Language } from '../../i18n/messages';
import { Dedication } from '../../models/Dedication';
import { Keepsake, type KeepsakeKind } from '../../models/Keepsake';
import { RadioShow } from '../../models/RadioShow';
import { MAX_RECORDING_BYTES, Recording } from '../../models/Recording';
import { User } from '../../models/User';
import type { AudioJoiner, AudioPart } from '../../utils/ffmpeg';
import { JOINED_MIME_TYPE } from '../../utils/ffmpeg';
import { istDay, istDayAfter } from '../../utils/istDate';
import { KIND_ICON, KIND_NAME, loadRecording } from '../voice/common';

// Mehfil Radio, run once a week by the worker (src/worker/radio.ts):
//   1. plan:    for each family with recordings this week, a show: a welcome, the family's
//               dedications, their best recordings (most ❤️ first), and a goodbye
//   2. render:  the spoken lines are read by Sarvam, and ffmpeg joins everything into one file
//   3. deliver: the show goes to everyone in the family ("रेडिओ" plays it again any time)

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ITEMS = 6;
const MAX_DEDICATIONS = 3;
// A long recording is cut after 3 minutes, so a show stays around 15–20 minutes at most.
const MAX_SECONDS = 180;
// The finished show is kept with this owner, apart from anyone's own recordings.
export const RADIO_OWNER = 'mehfil-radio';

/** The week a show belongs to: the IST day key of the Sunday on or before `now`. */
export const radioWeek = (now = Date.now()) => istDayAfter(now, -istDay(now).weekday).key;

type Segment = { script?: string; recordingId?: Types.ObjectId; waId?: string; label?: string };

/** Plans this week's show for every family that has something to play. */
export async function planShows(now = Date.now()): Promise<number> {
  const since = new Date(now - WEEK_MS);
  const week = radioWeek(now);
  const [keepsakes, dedications] = await Promise.all([
    Keepsake.find({
      createdAt: { $gte: since },
      recordingId: { $exists: true },
      familyId: { $exists: true },
    }),
    Dedication.find({ createdAt: { $gte: since } }),
  ]);
  const families = new Set([...keepsakes, ...dedications].map((x) => String(x.familyId)));

  let planned = 0;
  for (const familyId of families) {
    if (await RadioShow.exists({ familyId, week })) continue;
    const people = await User.find({ familyId, step: 'done' });
    const nameOf = new Map(people.map((p) => [p.waId, p.name ?? '']));
    const elder = people.find((p) => p.role === 'elder');
    const language: Language = elder ? languageOf(elder) : env.DEFAULT_LANGUAGE;

    const items = keepsakes
      .filter((k) => String(k.familyId) === familyId)
      .sort(
        (a, b) =>
          b.hearts.length - a.hearts.length || a.createdAt.getTime() - b.createdAt.getTime(),
      )
      .slice(0, MAX_ITEMS);
    const notes = dedications
      .filter((d) => String(d.familyId) === familyId)
      .slice(0, MAX_DEDICATIONS);

    const segments: Segment[] = [
      { script: t(language, 'radioIntro', { count: items.length + notes.length }) },
    ];
    for (const d of notes) {
      const name = nameOf.get(d.waId) ?? '';
      segments.push({
        // A typed dedication is read out; a spoken one is introduced and played.
        script: d.recordingId
          ? t(language, 'radioDedication', { name })
          : t(language, 'radioDedicationText', { name, text: d.text ?? '' }),
        recordingId: d.recordingId ?? undefined,
        waId: d.waId,
        label: `💌 ${t(language, 'radioDedicationLabel', { name })}`,
      });
    }
    for (const k of items) {
      const kind = k.kind as KeepsakeKind;
      const name = nameOf.get(k.waId) ?? '';
      segments.push({
        script: t(language, 'radioItem', {
          name,
          kind: t(language, KIND_NAME[kind]),
          title: k.title,
        }),
        recordingId: k.recordingId ?? undefined,
        waId: k.waId,
        label: `${KIND_ICON[kind]} ${name}: ${k.title}`,
      });
    }
    segments.push({ script: t(language, 'radioOutro') });

    try {
      await RadioShow.create({ familyId, week, language, segments });
      planned++;
    } catch (err) {
      // Another run planned it at the same moment (unique family + week): fine.
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  return planned;
}

export type ShowDoc = HydratedDocument<InferSchemaType<typeof RadioShow.schema>>;

/** Reads the spoken lines, joins everything, and keeps the finished show. */
export async function renderShow(show: ShowDoc, join: AudioJoiner): Promise<void> {
  try {
    const parts: AudioPart[] = [];
    let recordings = 0;
    for (const segment of show.segments) {
      // Without Sarvam the show is the recordings alone, back to back.
      if (segment.script && isSarvamConfigured()) {
        try {
          parts.push({
            data: await synthesize(segment.script, show.language as Language),
            mimeType: 'audio/mpeg',
          });
        } catch (err) {
          console.error('Radio: a spoken line failed; going on without it:', err);
        }
      }
      const recording = await loadRecording(segment.recordingId);
      if (recording) {
        parts.push({ ...recording, maxSeconds: MAX_SECONDS });
        recordings++;
      }
    }
    if (recordings === 0) {
      show.set('status', 'empty');
      await show.save();
      return;
    }
    const audio = await join(parts);
    if (audio.length > MAX_RECORDING_BYTES) throw new Error(`Show too big (${audio.length} bytes)`);
    const saved = await Recording.create({
      waId: RADIO_OWNER,
      data: audio,
      mimeType: JOINED_MIME_TYPE,
    });
    show.set({ status: 'ready', recordingId: saved._id, error: undefined });
    await show.save();
  } catch (err) {
    console.error(`Radio: show ${show.id} failed:`, err);
    show.set({ status: 'failed', error: err instanceof Error ? err.message : String(err) });
    await show.save();
  }
}

/** The show as a message: what is in it, and the audio. */
export async function showReply(show: ShowDoc, language: Language): Promise<Reply> {
  const contents = show.segments.flatMap((s) => (s.label ? [s.label] : []));
  return {
    text: t(language, 'radioShow', { contents: contents.join('\n') }),
    audio: await loadRecording(show.recordingId),
  };
}

/** Sends a finished show to everyone in the family. */
async function deliverShow(show: ShowDoc): Promise<NotifyResult[]> {
  const people = await User.find({ familyId: show.familyId, step: 'done' });
  const results: NotifyResult[] = [];
  for (const person of people) {
    const lang = languageOf(person);
    results.push(
      await notify(person, [await showReply(show, lang)], {
        name: 'mehfil_update',
        summary: t(lang, 'radioSummary'),
      }),
    );
  }
  show.set('deliveredAt', new Date());
  await show.save();
  return results;
}

/** The whole weekly run: plan, render, deliver. Safe to run again (nothing is done twice). */
export async function runRadio(join: AudioJoiner, now = Date.now()) {
  const planned = await planShows(now);
  const queued = await RadioShow.find({ status: 'queued' });
  for (const show of queued) await renderShow(show, join);
  const ready = await RadioShow.find({ status: 'ready', deliveredAt: { $exists: false } });
  const results: NotifyResult[] = [];
  for (const show of ready) results.push(...(await deliverShow(show)));
  const failedShows = await RadioShow.countDocuments({ status: 'failed', week: radioWeek(now) });
  return {
    planned,
    rendered: queued.length,
    failedShows,
    delivered: ready.length,
    ...tally(results),
  };
}
