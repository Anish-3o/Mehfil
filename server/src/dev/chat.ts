// Mehfil in the terminal: try the bot with no WhatsApp, no database and no accounts.
//
//   npm run chat
//
// Two pretend phones: Aaji (an elder) and Ravi (her son). Type as one of them; Mehfil's
// replies print here. A number taps that button or menu row from the last reply. The
// database is a temporary one in memory, emptied when you quit. Riddles, proverbs, Tambola,
// medicines, the Wari and yoga work without keys; the friendly chat needs LLM_API_KEY and
// voice needs SARVAM_API_KEY in server/.env.
//
// Commands:  /aaji  /ravi      switch phone
//            /job <name>       run a scheduled job: morning, evening, weekly, reminders
//            /help             this list        /quit   leave

import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createInterface } from 'node:readline';
import { stdin, stdout } from 'node:process';
import { handleMessage } from '../bot/handleMessage';
import { runReminders } from '../features/care/reminders';
import { runBirthdays } from '../features/family/birthday';
import { runEveningPulse } from '../features/family/pulse';
import { runWeeklyQuestion } from '../features/family/question';
import { runDailyRiddle } from '../features/games/dailyRiddle';
import { useLocalOutbox } from '../whatsapp/client';

const PHONES = {
  aaji: { waId: '919800000001', label: '👵 Aaji' },
  ravi: { waId: '919800000002', label: '👨 Ravi' },
} as const;
type Phone = keyof typeof PHONES;

const JOBS: Record<string, () => Promise<object>> = {
  morning: async () => ({ birthdays: await runBirthdays(), riddle: await runDailyRiddle() }),
  evening: () => runEveningPulse(),
  weekly: () => runWeeklyQuestion(),
  reminders: () => runReminders(),
};

// The buttons or rows of the last message each phone received, so "2" can tap one.
const lastChoices = new Map<string, { id: string; title: string }[]>();
const nameOf = (waId: string) => Object.values(PHONES).find((p) => p.waId === waId)?.label ?? waId;

interface Interactive {
  type: string;
  body?: { text?: string };
  action?: {
    buttons?: { reply: { id: string; title: string } }[];
    button?: string;
    sections?: { rows: { id: string; title: string; description?: string }[] }[];
  };
}

function show(to: string, message: Record<string, unknown>): void {
  const who = `\n┌─ Mehfil → ${nameOf(to)}`;
  const type = message.type as string;
  if (type === 'text') {
    console.log(`${who}\n${(message.text as { body: string }).body}`);
    return;
  }
  if (type === 'interactive') {
    const box = message.interactive as Interactive;
    const choices =
      box.type === 'button'
        ? (box.action?.buttons ?? []).map((b) => ({ id: b.reply.id, title: b.reply.title }))
        : (box.action?.sections?.[0]?.rows ?? []).map((r) => ({
            id: r.id,
            title: r.description ? `${r.title} — ${r.description}` : r.title,
          }));
    lastChoices.set(to, choices);
    console.log(`${who}\n${box.body?.text ?? ''}`);
    choices.forEach((c, i) => console.log(`   [${i + 1}] ${c.title}`));
    return;
  }
  if (type === 'audio') console.log(`${who}\n🔊 (a voice message)`);
  else if (type === 'image') console.log(`${who}\n🖼️ (a photo)`);
  else if (type === 'template') console.log(`${who}\n📨 (a template message, outside 24 hours)`);
  else console.log(`${who}\n(${type})`);
}

/** One line typed (or piped in) on the current phone. */
async function handleLine(line: string, state: { phone: Phone; messageNo: number }) {
  if (line === '/help') {
    console.log('/aaji  /ravi  /job morning|evening|weekly|reminders  /quit');
    return;
  }
  if (line === '/aaji' || line === '/ravi') {
    state.phone = line.slice(1) as Phone;
    return;
  }
  if (line.startsWith('/job')) {
    const job = JOBS[line.split(/\s+/)[1] ?? ''];
    if (!job) console.log('Jobs: morning, evening, weekly, reminders');
    else console.log('\nJob summary:', JSON.stringify(await job()));
    return;
  }
  const { waId } = PHONES[state.phone];
  const choice = /^\d+$/.test(line) ? lastChoices.get(waId)?.[Number(line) - 1] : undefined;
  try {
    await handleMessage({
      id: `local.${++state.messageNo}`,
      waId,
      type: 'text',
      text: choice ? choice.title : line,
      buttonId: choice?.id,
    });
  } catch (err) {
    console.log(`\n⚠️ ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function main(): Promise<void> {
  console.log('Starting a temporary database…');
  const db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
  useLocalOutbox(show);
  console.log(
    '\n🪷 Mehfil in the terminal. Start with "नमस्कार".\n' +
      'Numbers tap a button · /aaji or /ravi switch phone · /job morning|evening|weekly|reminders · /quit',
  );

  const state = { phone: 'aaji' as Phone, messageNo: 0 };
  const rl = createInterface({ input: stdin, output: stdout });
  // Piped input closes the reader once read; the lines already read still come through.
  let closed = false;
  rl.on('close', () => {
    closed = true;
  });
  const prompt = () => {
    if (closed) return;
    rl.setPrompt(`\n${PHONES[state.phone].label} > `);
    rl.prompt();
  };
  prompt();
  try {
    // Line by line, so a piped-in script of messages works as well as typing.
    for await (const raw of rl) {
      const line = raw.trim();
      if (line === '/quit' || line === '/exit') break;
      if (line) await handleLine(line, state);
      prompt();
    }
  } finally {
    rl.close();
    useLocalOutbox(null);
    await mongoose.disconnect();
    await db.stop();
  }
}

void main();
