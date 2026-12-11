# Mehfil · मैफल

A happy WhatsApp club for India's elders and their families, starting with Marathi and Maharashtra.
Elders play, share and laugh every day, families feel close, and care happens quietly in the background.

- **The full plan:** [MEHFIL_PLAN.md](MEHFIL_PLAN.md)
- **Old Python code** (Doctor Ki Baat, kept as a reference while porting): [legacy/python/](legacy/python/)

## Status: Stage 1 (fun core)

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
  (good, okay, low) for the family summary that comes in Stage 2.
- **Voice:** speak to it and it speaks back (text + audio).
- **Words that always work:** `मेनू` / menu, `कोडे`, `म्हण`, `अंताक्षरी`, `उखाणा`, `तंबोला`,
  `कोड` (family code), `भाषा`, `मदत`,
  and `माहिती पुसा` / `delete my data` (erases everything after a confirmation).

Next (Stage 2, family): the family's evening summary, the weekly family question, sharing ukhane
for family votes, family Tambola with one caller, and a daily riddle push.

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
│   │   ├── routes/           webhook (GET verify, POST messages), health
│   │   ├── whatsapp/         signature check, webhook parser, Cloud API client
│   │   ├── bot/              handleMessage → router → onboarding, commands, family, menu, delete
│   │   ├── features/         games/ (quiz, antakshari, ukhane, tambola), chat (memory + mood)
│   │   ├── culture/          riddles, proverbs, songs, ukhane examples
│   │   ├── domain/           answer matching, antakshari letters, tambola tickets
│   │   ├── ai/               claude, sarvam, companion reply, ukhana judge, prompts
│   │   ├── i18n/             fixed messages in Marathi, Hindi, English
│   │   ├── models/           User, Family, ChatTurn, GameResult, MoodNote, ProcessedMessage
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

Vercel's free Hobby plan is for non-commercial use only. Move to a paid plan before charging users.

## Known limits

- **Memory is short:** the last 10 messages, kept for 30 days.
- **Games are one player against the bot** for now. The Antakshari song list is small, so the bot
  often runs out of songs (and you win). Sung voice notes may be transcribed poorly: test with real singing.
- **Tambola tickets are text,** with called numbers struck through. Ticket images come later.
- **The bot cannot write first:** a parent added by family is greeted only after they message the bot.
  Messages the bot starts (morning riddle, reminders) need approved WhatsApp templates (later stage).
- **Audio file, not voice-note look:** replies are MP3. A true WhatsApp voice note needs OGG/Opus.
- **Long voice notes:** very long recordings may be slow or rejected by speech-to-text. Test real lengths.
- **Native speaker check needed:** the Marathi and Hindi messages (`server/src/i18n/messages.ts`) and
  the riddles, proverbs, songs and ukhane (`server/src/culture/`), before real users see them.
