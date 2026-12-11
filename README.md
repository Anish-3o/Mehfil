# Mehfil · मैफल

A happy WhatsApp club for India's elders and their families, starting with Marathi and Maharashtra.
Elders play, share and laugh every day, families feel close, and care happens quietly in the background.

- **The full plan:** [MEHFIL_PLAN.md](MEHFIL_PLAN.md)
- **Old Python code** (Doctor Ki Baat, kept as a reference while porting): [legacy/python/](legacy/python/)

## Status: Stage 2, part A (family)

The bot on WhatsApp:

- **Setup:** choose a language (मराठी, हिंदी, English) → agree to the privacy note → name → "for me" or "for my parent".
- **Families:** every elder gets a 6-letter family code. A son or daughter can add a parent by phone number;
  the parent is greeted by name when they first write. Others join with `JOIN <code>`.
- **Games** (typed or spoken; all give points):
  - 🪷 **Kodi** (riddles) and 📜 **Mhani** (finish the proverb): two tries, a first-letter hint.
    Spelling slips are forgiven.
  - 🎵 **Antakshari:** the bot names a song; you answer with a song that starts with its last letter
    (type it or sing a voice note), and so on. Beat the bot, or reach 8 songs, to win.
  - 💍 **Ukhane:** say an ukhana; Claude scores it 1–10 with a warm comment.
  - 🎱 **Tambola:** get a ticket, hear 5 numbers per tap, and claim Jaldi Five, the lines and Full House.
- **Chat with memory:** Claude remembers the last 10 messages, and quietly notes an elder's mood
  (good, okay, low) for the family.
- **Family Pulse:** every evening each family member gets a card about each elder: 🟢 all good,
  🟡 quiet or low today, 🔴 a worry mentioned or 2 silent days. It shows chats, games, mood and short
  notes, never the chat itself, and has a "💌 Send good night" button.
- **Family messages:** "💌 Message family" (or a button on a card) passes on the next message, typed or
  a voice note (the recording itself is forwarded), with a reply button.
- **Family question of the week:** every Sunday each elder gets a question about their life ("What was
  your first job?"). The answer, in their own voice, goes to the whole family. Elders can ask any time.
- **Family points:** the week's game points for everyone in the family.
- **SOS:** `वाचवा` / `बचाओ` / `SOS` alerts every family member at once with the number to call,
  and tells the elder to call 112 if it is serious.
- **Voice:** speak to it and it speaks back (text + audio).
- **Words that always work:** `मेनू` / menu, `कोडे`, `म्हण`, `अंताक्षरी`, `उखाणा`, `तंबोला`,
  `संदेश`, `गुण`, `प्रश्न`, `वाचवा`, `कोड` (family code), `भाषा`, `मदत`,
  and `माहिती पुसा` / `delete my data` (erases everything after a confirmation).

Next (Stage 2, part B): birthdays, "no reply for days" alerts, family votes on ukhane, family Tambola
with one caller, and a daily riddle.

## Tech stack

| Part                   | Technology                                                            |
| ---------------------- | --------------------------------------------------------------------- |
| Server                 | TypeScript, Express 5, Zod                                            |
| Database               | MongoDB (Mongoose)                                                    |
| WhatsApp               | WhatsApp Cloud API (plain `fetch`)                                    |
| Speech (Marathi/Hindi) | Sarvam AI (`saaras:v4` speech-to-text, `bulbul:v3` voice)             |
| AI replies             | Claude (`@anthropic-ai/sdk`)                                          |
| Hosting                | Vercel (`api/index.ts` runs the Express app)                          |
| Tests                  | Jest + Supertest, with fakes for WhatsApp, Sarvam, Claude and MongoDB |

## Project structure

```
mehfil/
├── api/index.ts              Vercel entry → server/src/vercel.ts
├── server/
│   ├── src/
│   │   ├── app.ts            Express app (webhook mounted before the JSON parser)
│   │   ├── server.ts         local server   ·  vercel.ts  serverless entry
│   │   ├── config/           env.ts (Zod-checked settings), db.ts
│   │   ├── routes/           webhook (GET verify, POST messages), cron (evening, weekly), health
│   │   ├── whatsapp/         signature check, webhook parser, Cloud API client
│   │   ├── bot/              handleMessage → router → onboarding, commands, family, menu, delete,
│   │   │                     notify (messages the bot starts: 24-hour window or template)
│   │   ├── features/         games/ (quiz, antakshari, ukhane, tambola), chat (memory + mood),
│   │   │                     family/ (pulse, relay, question, leaderboard, sos)
│   │   ├── culture/          riddles, proverbs, songs, ukhane examples, family questions
│   │   ├── domain/           answer matching, antakshari letters, tambola tickets, pulse colours
│   │   ├── ai/               claude, sarvam, companion reply, ukhana judge, prompts
│   │   ├── i18n/             fixed messages in Marathi, Hindi, English
│   │   ├── models/           User, Family, ChatTurn, GameResult, MoodNote, Story, Alert,
│   │   │                     ProcessedMessage
│   │   └── middleware/, utils/
│   └── tests/
├── public/                   placeholder home page
├── docker-compose.yml        local MongoDB
└── legacy/python/            the old Doctor Ki Baat code
```

## Run it locally

### 1. Install

```bash
npm run setup
```

### 2. Database

Either start MongoDB with Docker:

```bash
docker compose up -d
```

or create a free MongoDB Atlas cluster and put its connection string in `MONGO_URI`.

### 3. Settings

```bash
cp server/.env.example server/.env
```

Fill in `server/.env`:

- **Claude:** `LLM_API_KEY` from platform.claude.com.
- **Sarvam:** `SARVAM_API_KEY` from dashboard.sarvam.ai.
- **WhatsApp** (developers.facebook.com → create an app with the WhatsApp use case → **WhatsApp → API Setup**):
  `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID`, and `APP_SECRET` (App settings → Basic). Choose any `VERIFY_TOKEN`.
  Add your own phone number as a test recipient.
- **Optional:** `BOT_PHONE_NUMBER` (the bot's number, digits only, e.g. `919876543210`) adds a
  wa.me link to the message a family member gets after adding a parent.

### 4. Start

```bash
npm run dev
```

Check it: open http://localhost:4000/api/health.

### 5. Connect WhatsApp

Meta needs a public URL. In another terminal:

```bash
ngrok http 4000
```

In Meta's dashboard → **WhatsApp → Configuration**:

- Callback URL: `https://<your-ngrok-link>/api/webhook`
- Verify token: your `VERIFY_TOKEN`
- Subscribe to the **messages** field.

### 6. Try it

1. Send **नमस्कार** to the test number and finish setup.
2. Send **कोडे** and answer the riddle, by text or by a voice note.
   Try **अंताक्षरी** (sing a voice note), **उखाणा** and **तंबोला** too.
3. Chat a little, then ask something about what you said earlier: it should remember.
4. Choose "for my parent" with a second phone to try adding a parent.
5. With both phones: send **संदेश** from one, then a voice note; send **गुण**; send **प्रश्न** from the elder's
   phone and answer by voice. Try the evening card by calling the job yourself:
   `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:4000/api/cron/evening`

**Also test with elderly voices:** ask 3–5 Aaji/Ajoba to send a voice note (slow speech, dialect, background TV).
Note how often Sarvam hears them correctly. This decides whether voice works for real users.

## Checks

```bash
npm test            # server tests (no keys needed; MongoDB runs in memory)
npm run lint
npm run typecheck
```

## Deploy on Vercel

1. Push to GitHub, import the repo on vercel.com.
2. Add the keys from `server/.env.example` under **Settings → Environment Variables**
   (use a MongoDB Atlas `MONGO_URI`; keep `SKIP_SIGNATURE_CHECK=false`).
3. Set the Meta webhook to `https://<your-project>.vercel.app/api/webhook`.

4. Add `CRON_SECRET` (a long random string). Vercel then runs the jobs in `vercel.json`:
   the Family Pulse every day at 8:30 pm IST, and the family question on Sundays at 11 am IST.
   On the Hobby plan a job may run up to an hour late.

Vercel's free Hobby plan is for non-commercial use only. Move to a paid plan before charging users.

## Templates

WhatsApp lets the bot message someone freely only within 24 hours of their last message to it.
Outside that window, messages the bot starts (the evening card, a family message, the weekly question,
an SOS) need a **template** approved by Meta, and Meta charges for each one. Until templates are approved,
keep `USE_TEMPLATES=false`: those messages are then skipped, and the sender is told honestly.

Create two templates in **WhatsApp Manager → Message templates**, each in Marathi (`mr`), Hindi (`hi`)
and English (`en`). `{{1}}` is the person's name, `{{2}}` the news.

| Name            | Category                  | Body (English; translate for mr and hi)             |
| --------------- | ------------------------- | --------------------------------------------------- |
| `mehfil_update` | Utility (Meta may decide) | Hello {{1}}, news from your family on Mehfil: {{2}} |
| `mehfil_alert`  | Utility                   | Urgent, {{1}}: {{2}} Please call them now.          |

When both are approved in all three languages, set `USE_TEMPLATES=true`.
Design tip: elders who play daily keep their window open, so most messages to them stay free.

## Known limits

- **Memory is short:** the last 10 messages, kept for 30 days.
- **Games are one player against the bot** for now. The Antakshari song list is small, so the bot
  often runs out of songs (and you win). Sung voice notes may be transcribed poorly: test with real singing.
- **Tambola tickets are text,** with called numbers struck through. Ticket images come later.
- **The bot cannot write first** without templates (see Templates): a parent added by family is greeted
  only after they message the bot, and evening cards reach only people who wrote in the last day.
- **Mood notes are in English** (a few words, e.g. "mentioned knee pain") even on Marathi cards.
- **Jobs run one family after another,** within Vercel's 60-second limit. Fine for a pilot of a few
  hundred families; larger numbers will need batching or a queue.
- **Audio file, not voice-note look:** replies are MP3. A true WhatsApp voice note needs OGG/Opus.
- **Long voice notes:** very long recordings may be slow or rejected by speech-to-text. Test real lengths.
- **Native speaker check needed:** the Marathi and Hindi messages (`server/src/i18n/messages.ts`) and
  the riddles, proverbs, songs and ukhane (`server/src/culture/`), before real users see them.
