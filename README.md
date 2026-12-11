# Mehfil · मैफल

A happy WhatsApp club for India's elders and their families, starting with Marathi and Maharashtra.
Elders play, share and laugh every day, families feel close, and care happens quietly in the background.

- **The full plan:** [MEHFIL_PLAN.md](MEHFIL_PLAN.md)
- **Old Python code** (Doctor Ki Baat, kept as a reference while porting): [legacy/python/](legacy/python/)

## Status: Stage 0

The bot answers on WhatsApp:

- **Text message** → a short, warm reply in Marathi (written by Claude).
- **Voice note** → Sarvam turns it into text → Claude replies → you get the reply as **text and as audio**.
- Repeat deliveries from WhatsApp are ignored, so nobody gets two replies.

Games, onboarding, families and reminders come in the next stages.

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
│   │   ├── bot/              handleMessage (Stage 0 flow), dedupe
│   │   ├── ai/               claude, sarvam, companion reply, prompts
│   │   ├── i18n/             fixed messages in Marathi, Hindi, English
│   │   ├── models/           ProcessedMessage (repeat-delivery guard)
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

### 6. Try the milestone

From your phone, send the test number a **Marathi voice note**, for example _"नमस्कार, आज खूप छान हवा आहे"_.
You should get a Marathi text reply and an audio reply.

**Also test with elderly voices:** ask 3–5 Aaji/Ajoba to send a voice note (slow speech, dialect, background TV).
Note how often Sarvam hears them correctly. This decides whether voice works for real users.

## Checks

```bash
npm test            # server tests (no keys or database needed)
npm run lint
npm run typecheck
```

## Deploy on Vercel

1. Push to GitHub, import the repo on vercel.com.
2. Add the keys from `server/.env.example` under **Settings → Environment Variables**
   (use a MongoDB Atlas `MONGO_URI`; keep `SKIP_SIGNATURE_CHECK=false`).
3. Set the Meta webhook to `https://<your-project>.vercel.app/api/webhook`.

Vercel's free Hobby plan is for non-commercial use only. Move to a paid plan before charging users.

## Known limits (Stage 0)

- **No memory yet:** each message gets a fresh reply. Conversation memory comes in Stage 1.
- **One language for everyone:** `DEFAULT_LANGUAGE` (Marathi). Each person chooses in Stage 1.
- **Audio file, not voice-note look:** replies are MP3. A true WhatsApp voice note needs OGG/Opus.
- **Long voice notes:** very long recordings may be slow or rejected by speech-to-text. Test real lengths.
- **Free-form replies only:** the bot only answers within WhatsApp's 24-hour window. Messages the bot
  starts (morning riddle, reminders) need approved templates, in Stage 1 onwards.
- Marathi and Hindi bot messages in `server/src/i18n/messages.ts` must be checked by a native speaker.
