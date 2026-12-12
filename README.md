# Mehfil · मैफल

A happy WhatsApp club for India's elders and their families, starting with Marathi and Maharashtra.
Elders play, share and laugh every day, families feel close, and care happens quietly in the background.

- **The full plan:** [MEHFIL_PLAN.md](MEHFIL_PLAN.md)
- **Old Python code** (Doctor Ki Baat, kept as a reference while porting): [legacy/python/](legacy/python/)

## Status: Stage 6 code done (launch): next is your launch checklist

The bot on WhatsApp:

- **Setup:** choose a language (मराठी, हिंदी, English) → agree to the privacy note → name → "for me" or "for my parent".
- **Families:** every elder gets a 6-letter family code. A son or daughter can add a parent by phone number;
  the parent is greeted by name when they first write. Others join with `JOIN <code>`.
- **Games** (typed or spoken; all give points):
  - 🪷 **Kodi** (riddles) and 📜 **Mhani** (finish the proverb): two tries, a first-letter hint.
    Spelling slips are forgiven.
  - 🎵 **Antakshari:** the bot names a song; you answer with a song that starts with its last letter
    (type it or sing a voice note), and so on. Beat the bot, or reach 8 songs, to win.
  - 💍 **Ukhane:** say an ukhana; Claude scores it 1–10 with a warm comment. It then goes to the family
    (in the elder's own voice, if spoken), who give it 1–3 ⭐. Each star is a point, and every Sunday the
    family hears the best ukhana of the week.
  - 🎱 **Tambola:** alone, or **with the family**: the host invites everyone, who join with one tap; the
    host calls 5 numbers per tap and all players get them at once. Each prize (Jaldi Five, the lines,
    Full House) goes to whoever claims it first.
  - 🌞 **Riddle of the day:** every morning everyone gets the same riddle, so the family can race to
    solve it. Elders get it even outside the 24-hour window (as a template); family members only inside it.
- **Chat with memory:** Claude remembers the last 10 messages, and quietly notes an elder's mood
  (good, okay, low) for the family.
- **Family Pulse:** every evening each family member gets a card about each elder: 🟢 all good,
  🟡 quiet or low today, 🔴 a worry mentioned or 2 silent days. It shows chats, games, mood and short
  notes, never the chat itself, and has a "💌 Send good night" button.
- **Family messages:** "💌 Message family" (or a button on a card) passes on the next message, typed or
  a voice note (the recording itself is forwarded), with a reply button.
- **Family question of the week:** every Sunday each elder gets a question about their life ("What was
  your first job?"). The answer, in their own voice, goes to the whole family. Elders can ask any time.
- **Family points:** the week's game points (and ukhane stars) for everyone in the family.
- **Birthdays:** `वाढदिवस` saves a birthday (`15/8`, `15 ऑगस्ट`); family members can also save an elder's.
  The day before a grandchild's birthday the elders are told, so they can wish first. On the day Mehfil
  wishes the person, and the rest of the family gets a "🎂 Send a wish" button.
- **Quiet-day alerts:** if an elder has not written for 3 days, the family is asked to call (with the number);
  after 7 days, a stronger alert, once. When the elder writes again, the family hears they are back.
- **SOS:** `वाचवा` / `बचाओ` / `SOS` alerts every family member at once with the number to call,
  and tells the elder to call 112 if it is serious.
- **Voice:** speak to it and it speaks back (text + audio).
- **🎙️ Voice corner (Stage 4):** everything an elder says here is kept, with the recording, in the
  **family treasure** (`खजिना`), where anyone in the family can play it again and tap ❤️.
  - 🌾 **Ovi, Abhang, stories, poems:** sing or tell it as a voice note. A song is kept even when
    speech-to-text cannot follow the singing.
  - 🍲 **Aajichi Rasoi:** the elder names a dish and tells how to make it. A family member taps
    "👩‍🍳 I cooked it!" and sends a photo; Aaji gives it 1–3 ⭐, and the cook hears the rating.
  - 🙋 **Ask Aaji / Ask Ajoba:** a family member asks for advice; the elder answers by voice, and the
    answer goes back to them. Elders send `सल्ला` to see questions still waiting.
  - ⏳ **Time capsule:** a message for someone in the family, sealed until their next birthday, 1, 5 or
    10 years from now, or a chosen date. They know one is waiting; it opens on the day.
  - Every Wednesday morning elders get a nudge to share one thing (an Ovi, a story, a recipe, an Abhang).
  - 📻 **Mehfil Radio:** every Sunday each family gets its own show: a spoken welcome, the week's
    dedications (`फर्माईश`), the family's best recordings (most ❤️ first), each introduced by the radio
    voice, and a goodbye. `रेडिओ` plays the latest show again. Only the family's own voices are used.
    The show is made by a separate worker with ffmpeg (see [Mehfil Radio worker](#mehfil-radio-worker)).
- **💚 Health & Wari (Stage 5),** under More → `तब्येत आणि वारी`; care stays quiet in the background:
  - 💊 **Medicine reminders:** `औषध` (or More → Medicines). An elder adds their own; a son or daughter
    can add a parent's (the parent hears it from Mehfil). Type or say the name and dose, then tap the
    times (morning, afternoon, evening, night, or a mix). Or send a **prescription photo**: Claude
    reads it, shows what it read with "please check with the doctor or chemist", and reminders start
    only after "✅ Correct". Each person can change their four reminder times.
  - At the time, the elder gets one reminder with a **✅ Taken** button (or replies `घेतली`). If it is
    not marked taken after an hour, the family is told gently, with a button to message them; if the
    elder takes it later, the family hears that too. The evening card shows "medicines: 2 of 2 taken".
  - 🚨 **Real or scam?** `खरं की फसवं?` then forward the message or send a screenshot. Claude says
    🚨 scam, ⚠️ suspicious or ✅ safe, with short reasons, and always the rule "never share an OTP or PIN;
    call 1930 if cheated". A forwarded message with a link, or words about money, OTPs, prizes or the
    police, is checked without asking. Without the AI, the warning signs alone decide (never "safe").
  - 🩺 **Doctor's advice:** `डॉक्टर`, then record what the doctor says (or type it). Claude makes a short
    summary in plain words from the doctor's words only: medicines and when, food, tests, next visit,
    anything unclear. It goes to the elder and the family, each in their own language, with the
    recording to hear again; one tap turns the medicines into reminders. Past visits can be looked up.
  - 🚩 **Virtual Wari:** `वारी`. Everyone's daily walks (15 or 30 minutes with one tap, or "45 मिनिटे",
    "2 km", "3000 पावलं", typed or said) add up as if the family walked with the palkhi from Alandi to
    Pandharpur (about 250 km). Each stop reached (Pune, Jejuri, the ringan…) is shared with the family;
    reaching Pandharpur is celebrated, and the next Wari begins. At most 20 km a person a day count.
  - 🧘 **5-minute yoga:** `योग`. One gentle chair routine a day (wake-up, pranayam, stretch, strong
    legs), sent as text and read aloud, with a safety note. "✅ Done" notes it.
  - The evening card also shows the elder's walk and yoga.
- **⭐ Family plan (Stage 6):** off until you switch it on (`BILLING_ENABLED`). Then each family gets a
  free trial (30 days), and after it the family features need ₹199 a month (or $5 from abroad), paid
  with a Razorpay link (UPI, card, net banking) sent in the chat. `प्लॅन` shows the plan. Paid: family
  Tambola, the evening card, quiet-day alerts, medicine reminders, doctor's advice. Always free: solo
  games, chat, the voice corner, Mehfil Radio, **SOS** and the **scam check**. Families are reminded 3 days
  before the plan ends. See [Family plan and payments](#family-plan-and-payments).
- **🪔 Festivals (Stage 6):** on Makar Sankranti, Gudi Padwa, Ashadhi Ekadashi, Ganeshotsav and Diwali,
  everyone gets a greeting with something to do together (an ukhana, a recipe, an Abhang or aarti, the
  Wari, a wish to send). Dates for 2027–2028 are in `server/src/culture/festivals.ts`; add each new year.
- **🎉 Year in Review (Stage 7):** `वर्ष` / `year` (in More from December to mid-January) shows the
  family's year on Mehfil: games and the champion, the best ukhana, the most-loved recording, memories,
  Mehfil Radio, Wari kilometres and yoga. Everyone gets it on the morning of 31 December. Health details
  are left out.
- **🔒 Privacy:** `गोपनीयता` / `privacy` (also in More, and allowed before agreeing during setup) gives a
  plain-words summary and a link to the full policy (`PUBLIC_URL/privacy`). Public pages: `/privacy`
  and `/terms` (with the refund policy Razorpay asks for).
- **Daily AI limit:** after `DAILY_AI_LIMIT` chat replies in a day (80), Mehfil suggests a game instead.
- **Words that always work:** `मेनू` / menu, `कोडे`, `म्हण`, `अंताक्षरी`, `उखाणा`, `तंबोला`,
  `संदेश`, `गुण`, `प्रश्न`, `वाढदिवस`, `आवाज`, `ओवी`, `अभंग`, `गोष्ट`, `कविता`, `रेसिपी`,
  `सल्ला`, `कॅप्सूल`, `खजिना`, `रेडिओ`, `फर्माईश`, `तब्येत`, `औषध`, `घेतली`, `डॉक्टर`, `वारी`, `योग`, `खरं की फसवं?`, `प्लॅन`, `वर्ष`, `गोपनीयता`, `अभिप्राय`, `वाचवा`, `कोड` (family code), `भाषा`, `मदत`,
  and `माहिती पुसा` / `delete my data` (erases everything after a confirmation).

- **Pilot tools (Stage 3):** a daily activity count per person (no content), a pilot report for the
  pilot team (send `report` to the bot, or every Sunday), and a feedback question (😍 🙂 🙁 plus a comment)
  after 1 and 3 weeks, or any time with `अभिप्राय` / `feedback`. The report also shows how many elders
  shared their voice each week (Stage 4's goal). See [Pilot](#pilot).

Next: the Pune pilot (see [Pilot](#pilot)) and the [launch checklist](#launch-checklist). Stage 7 (grow) has begun with Year in Review.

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
│   │   ├── routes/           webhook (GET verify, POST messages), cron (morning, evening, weekly,
│   │   │                     reminders), payments (Razorpay webhook),
│   │   │                     admin (pilot report), health
│   │   ├── whatsapp/         signature check, webhook parser, Cloud API client
│   │   ├── payments/         Razorpay payment links and webhook signature
│   │   ├── bot/              handleMessage → router → onboarding, commands, family, menu, delete,
│   │   │                     notify (messages the bot starts: 24-hour window or template)
│   │   ├── features/         games/ (quiz, daily riddle, antakshari, ukhane, tambola, family
│   │   │                     tambola), chat (memory + mood), family/ (pulse, relay, question,
│   │   │                     leaderboard, sos, birthday, inactivity, ukhane votes),
│   │   │                     pilot/ (activity counts, report, feedback), voice/ (heritage,
│   │   │                     rasoi, ask, capsule, treasure), radio/ (weekly show, listen,
│   │   │                     dedications), care/ (medicines, reminders, scam check,
│   │   │                     doctor visits, Virtual Wari, yoga),
│   │   │                     billing/ (plan access, subscribe, renewals)
│   │   ├── worker/radio.ts   the Mehfil Radio worker (runs outside Vercel, with ffmpeg)
│   │   ├── culture/          riddles, proverbs, songs, ukhane examples, family questions,
│   │   │                     the Wari route, yoga routines
│   │   ├── domain/           answer matching, antakshari letters, tambola tickets, pulse colours,
│   │   │                     birthday dates, capsule dates, quiet-day levels, medicine
│   │   │                     schedules, scam signs, walks and the Wari road
│   │   ├── ai/               claude, sarvam, companion reply, ukhana judge, care (prescription,
│   │   │                     visit summary, scam), prompts
│   │   ├── i18n/             fixed messages in Marathi, Hindi, English
│   │   ├── models/           User, Family, ChatTurn, GameResult, MoodNote, Story, Alert,
│   │   │                     Ukhana, FamilyTambola, DailyActivity, Feedback, Keepsake,
│   │   │                     Recording, Capsule, RadioShow, Dedication, Medicine, DoseLog,
│   │   │                     Visit, Exercise, Payment, ProcessedMessage
│   │   └── middleware/, utils/
│   └── tests/
├── public/                   home page, privacy policy, terms of use
├── docker-compose.yml        local MongoDB
└── legacy/python/            the old Doctor Ki Baat code
```

## Run it locally

### Try it first: no accounts needed

```bash
npm run setup
npm run chat
```

This opens a chat in the terminal. You type as Aaji, Mehfil replies right there, and buttons show up as numbered choices. It runs on a throwaway in-memory database, and nothing goes to WhatsApp. Games, menus, medicines and the Wari all work with no keys. Free chat (typing anything that isn't a command) needs `LLM_API_KEY` in `server/.env`; without it you see a "not set up" note.

- `/ravi` and `/aaji` switch phones (Ravi is the son).
- `/job morning|evening|weekly|reminders` runs a scheduled job.
- `/help` lists commands; `/quit` exits.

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
6. Also with both phones: send **तंबोला** and choose "With family"; send **उखाणा** and vote from the other
   phone; send **वाढदिवस**. The morning job (birthdays, riddle of the day, quiet-day alerts) is
   `/api/cron/morning`; the best ukhana of the week comes with `/api/cron/weekly`.
7. Voice corner: from the elder's phone send **ओवी** and sing a voice note, send **रेसिपी**, and try
   **कॅप्सूल**; from the other phone send **सल्ला**, tap "👩‍🍳 I cooked it!" and send a photo, then **खजिना**.
8. Care: send **औषध**, add a medicine with a time a few minutes ahead (⏰ Reminder times), then call
   `/api/cron/reminders` after that time. Tap ✅ Taken. Forward a fake "KYC update" SMS to the bot.
   Then try **डॉक्टर** (record yourself reading out a prescription), **वारी** and **योग**.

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
   birthdays, the riddle of the day and quiet-day alerts every day at 8 am IST, the Family Pulse every
   day at 8:30 pm IST, and the family question (and best ukhana) on Sundays at 11 am IST.
   On the Hobby plan a job may run up to an hour late.
5. **Medicine reminders need a job every 15 minutes,** which the Hobby plan cannot run (its crons run
   once a day). Use a free outside scheduler such as cron-job.org: call
   `https://<your-project>.vercel.app/api/cron/reminders` every 15 minutes with the header
   `Authorization: Bearer <CRON_SECRET>`. (On Vercel Pro you can add it to `vercel.json` instead.)
   A reminder goes out up to 30 minutes after its time, and never twice.

Vercel's free Hobby plan is for non-commercial use only. Move to a paid plan before charging users.

## Mehfil Radio worker

Vercel cannot run ffmpeg, so the weekly show is made by a small worker that runs once a week,
on Sunday morning before the 11 am family question. It plans each family's show, has Sarvam read the
spoken lines, joins everything with ffmpeg, and sends the show to the family. Running it twice is safe.

- **On Render or Railway:** create a **cron job** from `server/Dockerfile.radio` (it installs ffmpeg),
  with the same environment variables as Vercel, on the schedule `30 4 * * 0` (10 am IST, Sundays).
- **On your own computer:** install ffmpeg (or set `FFMPEG_PATH`), then `cd server && npm run radio`.

A show uses up to 3 dedications and 6 recordings from the last 7 days; each recording is cut after
3 minutes. A family with nothing new that week gets no show. Without Sarvam the show is the recordings
alone. The worker prints a summary (shows planned, made, failed, sent). A failed show keeps its error
in the `radioshows` collection.

The ffmpeg test (`tests/radio.test.ts`) runs only where ffmpeg is installed; elsewhere it is skipped.

## Family plan and payments

Payments are **off** by default (`BILLING_ENABLED=false`): everything is free, as in the pilot.
To charge families:

1. Create a Razorpay account and finish its KYC. For payments from abroad ($), ask Razorpay to turn on
   international payments.
2. In **test mode** first: Dashboard → Account & Settings → API keys → set `RAZORPAY_KEY_ID` and
   `RAZORPAY_KEY_SECRET`.
3. Dashboard → Webhooks → add `https://<your-project>.vercel.app/api/payments/razorpay` with the event
   **payment_link.paid** and a secret; set the same secret as `RAZORPAY_WEBHOOK_SECRET`.
4. Set `BILLING_ENABLED=true` (and `TRIAL_DAYS`, `PRICE_INR_MONTH`, `PRICE_USD_MONTH` if you like).
5. Send `प्लॅन` → pay with a test UPI or card → everyone in the family hears the plan is on.
   Then switch to live keys.

How it works: each tap on "Pay" makes a one-month Razorpay payment link (valid 7 days). Only the
amount, a description and our own reference id go to Razorpay. When Razorpay calls the webhook
(signature checked), the family's plan is extended by 30 days from the later of today, the trial end
or the time already paid for; the same event twice counts once. Paying is monthly, not an automatic
subscription: families get a reminder 3 days before the end. The pilot team (`ADMIN_NUMBERS`) always
has everything. Payment records are kept for the accounts when someone deletes their data, without
saying who paid. To change what is paid, see `server/src/features/billing/access.ts`.

Before charging, also: move to paid hosting (Vercel's free plan is non-commercial only), publish a
privacy policy and terms, and make sure Razorpay's checkout shows the business name you registered.

## Launch checklist

The code for launch is done; these steps are yours:

1. **Fill in the pages:** replace every `[...]` in `public/privacy.html`, `public/terms.html` and
   `public/index.html` (business name, address, contact email, grievance officer, prices, trial days,
   date). Have a lawyer check them against India's DPDP Act before charging anyone.
2. **Set `PUBLIC_URL`** to your site's address, so the bot links to the policy.
3. **Meta:** business verification, the WhatsApp display name, the privacy policy URL in the app
   settings, and the two templates approved in mr, hi and en (see [Templates](#templates)); then
   `USE_TEMPLATES=true`.
4. **Paid hosting:** Vercel Pro (the free plan is non-commercial), a paid MongoDB Atlas tier with
   backups, the reminders scheduler (every 15 minutes) and the Radio worker.
5. **Razorpay:** website verification uses the home, privacy, terms (refunds) and contact pages; then
   live keys and the webhook (see [Family plan and payments](#family-plan-and-payments)), and
   `BILLING_ENABLED=true`.
6. **Content checks:** a native speaker for all Marathi and Hindi text (`messages.ts`, `culture/`),
   a yoga teacher for the routines, and the festival dates against Kalnirnay each year.
7. **Launch near a festival** (Ganeshotsav or Diwali) and aim for the first 100 paying families.

## Pilot

The goal (MEHFIL_PLAN.md): 20–30 elders through one Jyeshtha Nagrik Sangh and one housing society, and
**most elders still active after 3 weeks**.

**Set up**

1. Put the pilot team's WhatsApp numbers in `ADMIN_NUMBERS` (comma-separated, with country code).
   Each of them sends any message to the bot once, so it knows them.
2. Send `report` to the bot to see the report. It also comes every Sunday (with the weekly job), and
   `GET /api/admin/report` (with `Authorization: Bearer $CRON_SECRET`) gives the same as JSON.

**What the report shows**

- Elders, family members, and families with both.
- Active elders today and in the last 7 days.
- **Still coming back:** of the elders who joined at least 1, 2 or 3 weeks ago, how many wrote during
  that week after joining. Week 3 is the pilot's main number.
- Last 7 days: elder messages (and the share sent as voice), games by type, stories, ukhane and votes,
  family Tambola games, SOS and quiet-day alerts.
- Feedback ratings and the latest comments. The pilot team also gets each rating and comment as it arrives.

**Before the first elder joins**

- [ ] Real keys on Vercel, MongoDB Atlas, Meta webhook connected (see Deploy on Vercel)
- [ ] `mehfil_update` and `mehfil_alert` approved, then `USE_TEMPLATES=true`
- [ ] A native speaker has checked `server/src/i18n/messages.ts` and `server/src/culture/`
- [ ] Voice tested with 3–5 elders (slow speech, dialect, background TV)
- [ ] `BOT_PHONE_NUMBER` set, so families get a working link to send their parents
- [ ] At the first meeting, help each elder send **नमस्कार** and finish setup on their own phone, and
      ask one family member each to join with the family code

## Templates

WhatsApp lets the bot message someone freely only within 24 hours of their last message to it.
Outside that window, messages the bot starts (the evening card, a family message, the weekly question,
a birthday, the riddle of the day for elders, a medicine reminder, an SOS or quiet-day alert) need a **template** approved by Meta, and Meta charges for each one. Until templates are approved,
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
- **Most games are one player against the bot;** only Tambola has a family mode. The Antakshari song list
  is small, so the bot often runs out of songs (and you win). Sung voice notes may be transcribed poorly: test with real singing.
- **Recordings are stored in MongoDB** (fine for a pilot: a voice note is usually 50–500 KB). Before
  launch, move them to a file store such as S3 or Cloudflare R2. Photos are taken only for a dish cooked
  from a family recipe, and are passed on, not kept. Prescription photos and scam screenshots are read
  by Claude and not kept. Doctor-visit recordings are kept, like other recordings.
- **Medicine reminders outside the 24-hour window** go as the `mehfil_update` template, which has no
  ✅ button: the elder replies `घेतली` instead. A reminder skipped (templates off) is not reported to
  the family as missed. Reminders are for remembering only: Mehfil never suggests a medicine or a dose.
- **Tambola tickets are text,** with called numbers struck through. Ticket images come later. In family
  Tambola, players whose 24-hour window has closed miss the numbers (no templates mid-game).
- **The bot cannot write first** without templates (see Templates): a parent added by family is greeted
  only after they message the bot, and evening cards reach only people who wrote in the last day.
- **Mood notes are in English** (a few words, e.g. "mentioned knee pain") even on Marathi cards.
- **Jobs run one family after another,** within Vercel's 60-second limit. Fine for a pilot of a few
  hundred families; larger numbers will need batching or a queue.
- **Audio file, not voice-note look:** replies are MP3. A true WhatsApp voice note needs OGG/Opus.
- **Long voice notes:** very long recordings may be slow or rejected by speech-to-text. Test real lengths.
- **Care content needs expert checks:** the yoga routines (a yoga teacher) and the Wari stops and
  distances (approximate; `server/src/culture/wari.ts`). Recording a doctor needs their permission,
  and long consultations may be too long for speech-to-text: typing the advice also works.
- **Native speaker check needed:** the Marathi and Hindi messages (`server/src/i18n/messages.ts`) and
  the riddles, proverbs, songs and ukhane (`server/src/culture/`), before real users see them.
