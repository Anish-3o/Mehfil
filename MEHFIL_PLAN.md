# 🎶 Mehfil: Product Plan

_A happy club for India's elders on WhatsApp, starting with Marathi and Maharashtra._

> **"Every day something to enjoy. Every week a reason to connect."**

_Name: **Mehfil** (मैफल in Marathi), a warm gathering of music, poetry and talk. "Mehfil" is a common word (e.g. Radio Mirchi runs "Mirchi Mehfil"), so check the trademark and domain before launch, and add a short descriptor in the domain or handle if needed (e.g. "Mehfil – for elders")._

---

## Contents

1. [The idea](#1-the-idea)
2. [Why now: what already exists](#2-why-now-what-already-exists)
3. [Languages and culture packs](#3-languages-and-culture-packs)
4. [Users and platform](#4-users-and-platform)
5. [All features](#5-all-features)
6. [Marathi festival calendar](#6-marathi-festival-calendar)
7. [User flow](#7-user-flow)
8. [Technology and code structure](#8-technology-and-code-structure)
9. [Stages](#9-stages)
10. [Money](#10-money)
11. [Main costs](#11-main-costs)
12. [Rules and risks](#12-rules-and-risks)
13. [Success measures](#13-success-measures)
14. [Next step](#14-next-step)

---

## 1. The idea

|                             |                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| **What**                    | A happy club for India's elders on WhatsApp                                                           |
| **Approach**                | Fun first, then family, then purpose, with care hidden inside                                         |
| **Marathi mode**            | For Marathi users the bot speaks Marathi as **Mehfil (मैफल)**, with Marathi games, songs and festivals |
| **Launch city**             | 📍 **Pune first**, then Mumbai, Nashik, Nagpur and Kolhapur                                           |
| **What makes it different** | Competitors sell **safety**. Mehfil sells **happiness**, with safety included.                        |

**In one line:** elders play, share and laugh every day, families feel close, and care happens quietly in the background.

---

## 2. Why now: what already exists

The market already has several kinds of products for elders in India:

| Type                            | Examples                                                   | What they do                                  |
| ------------------------------- | ---------------------------------------------------------- | --------------------------------------------- |
| Senior community apps           | Emoha, Khyaal, GenWise, Sukoon Unlimited                   | Separate apps with activities and communities |
| Paid human companions           | Goodfellows, GetCompanion                                  | Young people visit or call seniors            |
| AI companions and WhatsApp bots | Maitri, FamAI, Hassist, Silver Saathi, SoulM8, ElliQ (USA) | Check-ins, reminders, SOS                     |
| Life story recording            | Alfaaz, Storyworth, Remento                                | Turn memories into a book or recordings       |
| Government                      | Elder Line 14567                                           | Free national helpline for seniors            |

**Already crowded:** AI check-ins, medicine reminders, SOS and life stories.

**Still open (the gap that Mehfil fills):**

- **Joy and games** on normal WhatsApp, with nothing new to install
- **Purpose**: elders teaching, advising and sharing their skills
- **Family connection**: elders' voices become reasons for grandchildren to reply
- **Deep regional culture**: Marathi games, songs, festivals and heritage

⚠️ The name "Saathi" is already used by several products, so avoid it.

---

## 3. Languages and culture packs

- Content is built as **culture packs**, so new regions can plug in later.
- **Pack 1: Marathi 🟠** launches first, with games, festivals, songs and food.
- **Pack 2: Hindi.** Bot messages already exist in the current code.
- **Later:** Gujarati, Bengali, Tamil, Telugu.
- **Later still:** Marathi dialects such as Varhadi, Malvani, Ahirani and Kolhapuri.

---

## 4. Users and platform

| Who                     | Uses                                                       | How                                      |
| ----------------------- | ---------------------------------------------------------- | ---------------------------------------- |
| 👵 Aaji / Ajoba (elder) | **Normal WhatsApp**                                        | Voice notes, buttons, replies            |
| 👨‍👩‍👧 Family               | Normal WhatsApp now, a family app later                    | Setup, Family Pulse, games               |
| 🤖 Bot                  | **WhatsApp Cloud API** (Meta's official business platform) | Built on the current Doctor Ki Baat code |

**Notes on WhatsApp:**

- Users need **no WhatsApp Business app and no new app**.
- The bot needs its own phone number on the **Cloud API**. The WhatsApp Business _app_ can't run a bot.
- Replies within **24 hours** of the user's last message are free.
- Messages the bot starts (morning game, reminders, radio show) need **Meta-approved templates**, and Meta charges for each one. Fun content may count as "marketing", which costs more and may be limited.
- 💡 Design the product so elders **reply daily**. That keeps the free 24-hour window open.
- Use **only the official API**, never unofficial WhatsApp hacks, or the number may be banned.
- Group games pass messages **through the bot** instead of sitting inside normal family WhatsApp groups.

---

## 5. All features

Legend: ⭐ top feature · 🟠 Marathi pack · ✅ already built in the current code

### 🎵 Khel (Play)

- Daily riddle → 🟠 **Kodi (कोडी)**
- Purani Yaadein nostalgia quiz → 🟠 Pu La Deshpande's characters, old Marathi films and plays, Doordarshan Sahyadri
- 🟠 **Mhani quiz (म्हणी)**: complete the proverb, elders vs grandchildren
- ⭐🟠 **Ukhane competition (उखाणे)**: rhyming name-couplets, and the family votes for the best
- ⭐ **Antakshari** by voice note → 🟠 Bhavgeet (light poetic songs), Natya Sangeet (stage-play songs), Abhang (devotional songs)
- ⭐ **Voice Tambola (Housie)**: the bot calls numbers by voice, tickets arrive as images, players tap "Jaldi Five!"
- Hum and guess the song
- Shabd chain (word chain game)
- Cricket predictions

### 📻 Awaaz (Voice, purpose and heritage)

- **Farmaish Sunday radio show** → **"Mehfil Radio"**: the week's best voice notes, stories and dedications
- 🟠 **Aajichi Rasoi**: puran poli, modak, thalipeeth; the grandchild cooks one and Aaji rates it
- ⭐ **Ask Aaji / Ask Ajoba**: young people ask for life advice and elders answer by voice
- ⭐🟠 **Ovi and Abhang recordings**: _jatyavarchya ovya_ (grinding-stone songs) and Abhangs, preserving folk heritage
- 🟠 **Kathakathan**: Ajoba's stories, history and village tales
- 🟠 **Kavita corner**: Bahinabai, Kusumagraj, or the elder's own poems
- 🟠 **Vachan katta**: reading circle about favourite books
- ⭐ **Voice time capsule**: messages for the future ("Open this on your wedding day")
- **Aaji's class**: teaching shlokas, knitting or old games to children
- **Life story book**: stories turned into an audio book or printed book

### 👨‍👩‍👧 Parivaar (Family)

- **Family Pulse**: an evening card for the family (🟢 all good · 🟡 something missed · 🔴 needs attention)
- **Family question of the week** ("What was Ajoba's first job?")
- ⭐ **Good-night from the grandchild**: a daily nudge → 🟠 _"Shubh ratri Aaji"_
- Birthday helper (elders are reminded so they can wish grandchildren first)
- Family vs Aaji leaderboard
- Family tree by voice
- ⭐ **Year in Review**, a shareable card, plus monthly audio highlights

### 💚 Dekhbhaal (Care, kept quiet in the background)

- Quiet **mood check** from voice replies
- **Alerts that get more urgent step by step**: no reply → remind → alert main family member → alert everyone
- Medicine reminders ✅ (in Marathi)
- SOS / HELP ✅ (in Marathi)
- Doctor visit summaries ✅
- **Scam check** in Marathi: forward a suspicious message and get "🚨 Fake, don't reply"
- Walk together challenge → ⭐🟠 **Virtual Wari**: daily walks add up as if walking to Pandharpur
- 5-minute yoga and pranayam by voice
- Gentle memory trend from game scores (a hint for the family, **never a diagnosis**)

### 🤝 Community

- ⭐🟠 **Jyeshtha Nagrik Sangh** groups (senior citizen associations)
- 🟠 Nana-Nani parks and laughter clubs (Mumbai, Pune)
- 🟠 Bhajani mandal and kirtan voice-note circles
- Student pen pals (weekly voice notes)
- Nearby members, only when both sides agree and families are informed

---

## 6. Marathi festival calendar

| Month (approx.) | Festival                           | In the bot                                                          |
| --------------- | ---------------------------------- | ------------------------------------------------------------------- |
| Jan             | Makar Sankranti                    | _"Tilgul ghya, god god bola"_ voice exchange with grandchildren     |
| Feb             | Shiv Jayanti                       | Ajoba's Shivaji Maharaj stories                                     |
| Mar–Apr         | **Gudi Padwa**                     | New-year voice greetings from the whole family                      |
| Jun–Jul         | ⭐ **Ashadhi Wari**                | Virtual Wari walk + a daily Abhang, Tukaram and Dnyaneshwar stories |
| Jul–Aug         | Shravan, Mangalagaur, Nag Panchami | Old festival songs and memories                                     |
| Aug–Sep         | ⭐ **Ganeshotsav**                 | Aarti together by voice, modak challenge, home Ganpati photos       |
| Sep–Oct         | Navratri                           | Bhondla / Hadga songs                                               |
| Oct             | Kojagiri Purnima                   | Moonlight masala-milk story night                                   |
| Oct–Nov         | **Diwali**, Bhaubeej               | Faral challenge (chakli, karanji, ladoo), sibling messages          |

_Festival dates follow the Hindu calendar and change every year, so the bot reads them from a calendar file (`culture/calendar.py`)._

---

## 7. User flow

### 👨‍👩‍👧 Family member (sets it up)

```
1. Save Mehfil's number on WhatsApp → send "Hi"
2. Choose language (Marathi)
3. Add parent: name, number, interests (bhajan, cricket, cooking…)
4. Get a family code → share with siblings and grandchildren
5. Every evening → receive Family Pulse 🟢🟡🔴
6. If alert → call or check on parent
7. Join games, reply to Aaji's recipes and stories
```

### 👵 Elder (uses it daily)

```
1. Receive welcome message → say "Ho" (yes) to join
2. EVERY DAY:
     a. Morning: Kodi / quiz → reply by voice
     b. Medicine time: reminder → tap ✅ Given
     c. Evening: Antakshari / Ukhane / Tambola → play by voice
     d. Anytime: share a recipe, story, ovi or kavita → by voice
3. EVERY WEEK:
     a. Answer the family question
     b. Listen to Sunday Mehfil Radio 📻
4. On festival days → festival special
5. If in trouble → send "HELP" → family alerted 🚨
```

### 🤖 Bot (in the background)

```
LOOP every day:
   send game / riddle / quiz
   IF elder replies       → score it, note mood
   IF no reply or sad     → remind → still nothing → alert family
   IF medicine time       → send reminder → IF not given → alert family
   IF "HELP"              → alert all family members at once
   IF festival today      → send festival special
   at night               → send Family Pulse to family
LOOP every week:
   send family question
   collect best voice notes → make Mehfil Radio → send to all
```

---

## 8. Technology and code structure

### Who is building it

- A solo developer with **MERN + TypeScript** experience (MongoDB, Express, React, Node), plus WordPress, Shopify and ERP/CRM work.
- Has already built **BillBol**, a voice-first billing app for Indian kirana stores: voice in Hindi, Hinglish and Marathi, Sarvam AI, Claude, Express + MongoDB, React PWA, cron jobs on Vercel, separate data per shop, Jest tests.
- **So Mehfil uses the same stack as BillBol.** Much of the hard work (Marathi voice, AI, cron, security, tests) can be reused.

### Decision: rebuild in TypeScript, not Python

- The current Doctor Ki Baat code is Python (FastAPI + Postgres), about 2,800 lines.
- Rebuilding in TypeScript means **one language** for the bot, the family app and the website, plus **code reuse from BillBol**.
- The Python code stays as a **reference**: its prompts, medicine logic, reminder rules and tests are ported, not thrown away.

### Tech stack

Legend: ♻️ reuse from BillBol · 🔁 port from current Python code · 🆕 new

| Part                                                                    | Technology                                                                                                                                                                     | Source                                        |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| Language                                                                | TypeScript on Node 24                                                                                                                                                          | ♻️                                            |
| Server                                                                  | Express 5 + Zod (input checks) + helmet                                                                                                                                        | ♻️                                            |
| Database                                                                | MongoDB Atlas + Mongoose                                                                                                                                                       | ♻️                                            |
| "Ask later" search                                                      | MongoDB Atlas Vector Search                                                                                                                                                    | 🆕                                            |
| WhatsApp                                                                | Cloud API via plain `fetch` + webhook signature check                                                                                                                          | 🔁 `services/whatsapp.py`, `core/security.py` |
| Speech-to-text and voice replies (Marathi, Hindi)                       | **Sarvam AI**                                                                                                                                                                  | ♻️ `server/src/ai/sarvam.ts`                  |
| AI brain (game host, judging Ukhane/Mhani, summaries, mood, scam check) | **Claude** via `@anthropic-ai/sdk`. A fast, low-cost model (e.g. Haiku) for game replies, a stronger one (e.g. Sonnet) for summaries. Check current model names before coding. | ♻️ `server/src/ai/claude.ts`                  |
| Marathi word matching (Antakshari last letter, quiz answers)            | Phonetic matching, so AI is called only when needed                                                                                                                            | ♻️ `server/src/utils/phonetic.ts`             |
| Audio storage                                                           | Private bucket: Cloudflare R2 or Supabase Storage                                                                                                                              | 🔁 `services/storage.py`                      |
| Radio show audio (joining voice notes)                                  | ffmpeg in a small Docker worker (Railway or Render)                                                                                                                            | 🆕 (Stage 4)                                  |
| Scheduler                                                               | cron-job.org → `/cron/*` routes protected by a secret                                                                                                                          | ♻️ `cron.controller.ts`, `cronAuth.ts`        |
| Hosting                                                                 | Vercel for the API (paid plan before charging users)                                                                                                                           | ♻️ `vercel.ts`, `api/index.ts`                |
| Family data kept separate                                               | Each family is a "tenant", like each shop in BillBol                                                                                                                           | ♻️ `models/plugins/tenantScoped.ts`           |
| Family app (later)                                                      | React 19 + Vite **PWA** (installable, no app store needed)                                                                                                                     | ♻️ `client/` setup                            |
| Website                                                                 | Static landing + privacy page (or WordPress, if preferred)                                                                                                                     | 🔁 `app/web/`                                 |
| Payments                                                                | Razorpay subscriptions (UPI AutoPay)                                                                                                                                           | 🆕 (Stage 6)                                  |
| Tests                                                                   | Jest + supertest (server), Vitest (client)                                                                                                                                     | ♻️                                            |
| CI                                                                      | GitHub Actions                                                                                                                                                                 | ♻️ `.github/workflows/ci.yml`                 |

### Reuse from BillBol (`E:\Github\billbol`)

| BillBol file                                                           | Use in Mehfil                                   |
| ---------------------------------------------------------------------- | ----------------------------------------------- |
| `server/src/ai/sarvam.ts`                                              | Marathi/Hindi speech-to-text and text-to-speech |
| `server/src/ai/claude.ts`                                              | AI calls (host, judge, summaries, mood)         |
| `server/src/utils/phonetic.ts`                                         | Antakshari letter check, quiz answer matching   |
| `server/src/middleware/` (cronAuth, rateLimit, errorHandler, validate) | Same jobs in Mehfil                             |
| `server/src/models/plugins/tenantScoped.ts`                            | Keep each family's data separate                |
| `server/src/config/env.ts`, `db.ts`                                    | Settings and database connection                |
| `server/tests/helpers/`, `jest.config.js`, CI workflow                 | Test setup                                      |
| `client/` PWA setup                                                    | Family app later                                |

### Port from the current Python code

| Python file                                                                                   | TypeScript file                           |
| --------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `core/security.py`                                                                            | `middleware/whatsappSignature.ts`         |
| `bot/parser.py`, `bot/router.py`, `bot/replies.py`, `bot/send.py`                             | `bot/`                                    |
| `bot/onboarding.py`, `bot/family.py`                                                          | `bot/onboarding.ts`, `bot/family.ts`      |
| `services/whatsapp.py`                                                                        | `services/whatsapp.ts`                    |
| `prompts.py`                                                                                  | `ai/prompts.ts`                           |
| `domain/medicines.py`, `domain/formatting.py`                                                 | `domain/`                                 |
| `features/reminders.py`, `reminder_times.py`, `visits.py`, `prescriptions.py`, `questions.py` | `features/care/`                          |
| `i18n/en.py`, `i18n/hi.py`                                                                    | `i18n/en.ts`, `i18n/hi.ts` (+ 🆕 `mr.ts`) |
| `db/schema.sql`                                                                               | Mongoose models                           |
| `tests/`                                                                                      | Jest tests                                |

### New code structure (TypeScript)

```
mehfil/
├── api/index.ts                 Vercel entry
├── server/
│   ├── src/
│   │   ├── app.ts, server.ts, vercel.ts
│   │   ├── config/              env.ts (Zod), db.ts
│   │   ├── routes/              webhook, cron (daily, pulse, weekly, reminders), health
│   │   ├── middleware/          whatsappSignature, cronAuth, rateLimit, errorHandler
│   │   ├── bot/                 parser, router, onboarding, family codes, replies, send
│   │   ├── culture/             culture packs
│   │   │   ├── marathi/         kodi, mhani, ukhane, quiz questions, festival games (JSON)
│   │   │   ├── hindi/           riddles, quiz questions
│   │   │   └── calendar.ts      festival dates → festival specials
│   │   ├── features/
│   │   │   ├── games/           riddle, quiz, antakshari, tambola, ukhane
│   │   │   ├── voice/           radio, rasoi, askElder, oviAbhang, kathakathan, capsule
│   │   │   ├── family/          pulse, weeklyQuestion, goodnight, birthdays
│   │   │   └── care/            mood, escalation, scam, wariWalk, reminders, visits
│   │   ├── domain/              scoring, antakshari rules, tambola tickets, pulse status, medicines
│   │   ├── models/              Family, Elder, Member, GameRound, Score, Mood, VoicePost,
│   │   │                        Medicine, Reminder, Alert, Walk, ProcessedMessage
│   │   ├── ai/                  claude, sarvam, prompts
│   │   ├── services/            whatsapp, storage, payments (later)
│   │   ├── i18n/                en, hi, mr (checked by a native Marathi speaker)
│   │   └── utils/               phonetic, IST time
│   └── tests/
├── client/                      family PWA (Stage 7)
├── web/                         landing page + privacy page
└── docs/                        this plan, pitch deck
```

### Low-cost start

| Service            | Start with                                                        |
| ------------------ | ----------------------------------------------------------------- |
| Vercel             | Free Hobby plan for building and the pilot only, then a paid plan |
| MongoDB Atlas      | Free tier                                                         |
| cron-job.org       | Free                                                              |
| WhatsApp Cloud API | Free test number                                                  |
| Sarvam AI, Claude  | Pay as you go, with a daily limit per user                        |

---

## 9. Stages

| Stage                       | When        | Build                                                                                                                                                                   | Done when                                                         |
| --------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **0 Set up**                | Weeks 1–2   | TypeScript project from the BillBol skeleton; port WhatsApp webhook, signature check and parser; reuse Sarvam + Claude; MongoDB Atlas; WhatsApp test number; name check | The bot replies to a Marathi voice note with a Marathi voice note |
| **1 Fun core**              | Weeks 3–6   | Marathi language, onboarding, family codes, Kodi, Mhani quiz, Ukhane, Antakshari, Tambola, mood check                                                                   | Your own family plays daily for a week                            |
| **2 Family**                | Weeks 7–9   | Family Pulse, weekly question, "Shubh ratri Aaji", birthdays, leaderboard, alerts                                                                                       | Family members reply to elders                                    |
| **3 Pune pilot**            | Weeks 10–13 | 20–30 elders through one Jyeshtha Nagrik Sangh and one housing society                                                                                                  | Most elders still active after 3 weeks                            |
| **4 Voice and heritage**    | Months 4–5  | Mehfil Radio (ffmpeg worker), Aajichi Rasoi, Ask Aaji, Ovi and Abhang, Kathakathan, time capsule                                                                        | Elders share their voice every week                               |
| **5 Care + Wari**           | Month 5     | Port reminders, SOS, doctor summaries and prescriptions from the Python code; scam check; Virtual Wari; yoga                                                            | Care runs quietly in the background                               |
| **6 Launch in Maharashtra** | Month 6     | Meta verification, Marathi templates, privacy policy, elder consent, Razorpay payments, festival calendar, paid hosting                                                 | First 100 paying families                                         |
| **7 Grow**                  | Months 7–12 | Family PWA; Mumbai, Nashik, Nagpur; dialects; Hindi pack; Year in Review; partnerships                                                                                  | Steady monthly income                                             |

```
Set up → Fun core → Family → Pune pilot → Voice & heritage → Care + Wari → Launch → Grow
wk 1–2    wk 3–6    wk 7–9    wk 10–13      month 4–5         month 5     month 6  month 7–12
```

⏱️ **These times assume full-time work.** If you build Mehfil alongside your job, expect them to take about 1.5–2 times longer.

💡 **Timing tip:** if possible, run the pilot or launch near **Ganeshotsav or Diwali**, when families are together and in a festive mood.

⚠️ **Launch with only a few features.** Add the next ones only after elders enjoy the current ones.

---

## 10. Money

| Plan            | Price (suggestion) | Includes                                                         |
| --------------- | ------------------ | ---------------------------------------------------------------- |
| **Free**        | ₹0                 | Kodi, quiz, Mehfil Radio                                         |
| **Family plan** | ₹199 / month       | Games with family, Family Pulse, alerts, medicine reminders, SOS |
| **Abroad plan** | $5 / month         | Same as Family plan, for children living abroad                  |
| **One-time**    | Varies             | Life story book, Ovi and Abhang heritage album, time capsule     |

**Partners:**

- Jyeshtha Nagrik Sangh groups and housing societies (group plans)
- Senior homes
- Company charity budgets (CSR) and NGOs, paying for elders who can't
- Maharashtra Mandals abroad, to reach families overseas
- Festival sponsors for Ganeshotsav and Diwali specials, clearly marked and never pushy

---

## 11. Main costs

- **WhatsApp:** messages the bot starts (templates). Daily replies from elders keep the free 24-hour window open.
- **AI:** speech-to-text (Sarvam), voice replies (Sarvam) and AI replies (Claude). Keep a daily limit per user. Save money by checking game answers with phonetic matching first and calling AI only when needed, and by using a low-cost model for quick game replies.
- **Hosting and database:** move to paid plans before charging users. Vercel's free plan is for non-commercial use only.
- **People:** a native Marathi speaker for content and checking; moderators for community groups.

---

## 12. Rules and risks

- **Language quality:** a native Marathi speaker checks every message, game and prompt.
- **Speech-to-text:** test Sarvam AI on **elderly Marathi voices** early (slow speech, dialects, background noise). Bhashini is a backup option.
- **Respect and inclusivity:** treat religion and history (Shivaji Maharaj, Wari) with care, and keep women's festival events welcoming to widows.
- **Honesty:** never pretend the AI is a human.
- **Consent:** get consent from the **elder**, not only the family.
- **Community safety:** moderate groups; no money talk; no sharing of personal details.
- **Health:** mood and memory trends are hints, not diagnoses. Suggest a doctor or Elder Line 14567. SOS doesn't replace 112.
- **Copyright:** Mehfil Radio and albums use **only the elders' own voices**, never recorded film or stage songs.
- **WhatsApp:** official Cloud API only; follow template and messaging rules.
- **Privacy:** voice notes and mood data are sensitive. Keep a clear privacy policy and a "delete my data" option (already in the current code).

---

## 13. Success measures

- % of elders replying **every day**
- Games played per elder each week
- Family replies to elders each week
- Elders still active after 30 days
- Free users who upgrade to paid
- 🟠 Ovi, Abhang and stories recorded (the heritage count)

---

## 14. Next step

**Stage 0 (weeks 1–2):**

1. Rename the folder to `mehfil`, run `git init`, and commit the current Python code as a reference.
2. Create the TypeScript project (`server/`, `api/`) using BillBol's setup: Express 5, Mongoose, Zod, Jest, ESLint, Vercel entry.
3. Copy and adapt from BillBol: `sarvam.ts`, `claude.ts`, `phonetic.ts`, `cronAuth`, `rateLimit`, `errorHandler`, `env.ts`, `db.ts`.
4. Port the WhatsApp webhook: signature check, message parser, sending text, buttons and audio.
5. First milestone: send a Marathi voice note → Sarvam turns it into text → Claude replies → Sarvam speaks it → a Marathi voice note comes back.
6. Test Sarvam with a few **elderly** Marathi voice notes.
7. Check the trademark for "Mehfil" (ipindia.gov.in) and pick a domain.
