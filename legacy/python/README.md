# Mehfil

*Formerly "Doctor Ki Baat".* Mehfil is growing into a happy WhatsApp club for India's elders and their families: games, voice and family connection, with care built in. See [MEHFIL_PLAN.md](MEHFIL_PLAN.md) for the full plan.

**What the code does today** is the care part: *Doctor ne kya kaha, ab yaad rahega.* (What the doctor said, now you will remember.)

A WhatsApp helper for **families caring for elderly parents** in India.

Many elderly people use basic phones or no phone at all, so the bot is used by the **caregiver**: the son, daughter, grandchild or caretaker who goes to the doctor with them. One caregiver can look after several people (Papa, Mummy, Dadi). The elderly person doesn't need a smartphone.

- 🎙️ **Record the doctor:** send a voice note, get a clear summary about that person (text + voice note). The full recording is saved so you can **listen again** any time.
- 📷 **Scan a prescription:** send a photo, get "which medicine, when" in simple words, and confirm to turn on reminders.
- ⏰ **Medicine reminders:** a WhatsApp message to the caregiver at each medicine time ("Time for Papa's morning medicines") with a **✅ Given** button. If a dose isn't marked given, another family member gets an alert.
- ❓ **Ask later:** ask by voice or text ("Can Papa eat bananas?"). Answers come only from that person's own doctor visits and prescriptions.
- 👥 **Several people:** with more than one person added, the bot asks **"Who is this for?"** with a button per name (unless the question already names them).
- 👨‍👩‍👧 **Other family:** a brother or sister joins with a code, picks their own language, and gets summaries and missed-dose alerts in it.

Built with FastAPI, PostgreSQL + pgvector, and the WhatsApp Cloud API. Deploys on Vercel.

## How it works

```
Caregiver sends a voice note / photo / question
   └─ more than one person added? → "Who is this for?" [Papa] [Mummy]

Voice note ─→ speech-to-text ─→ is it the doctor's advice or a question?
   ├─ doctor's advice → "Papa's doctor visit" card + voice note + saved recording
   │                    → [🔊 Listen again] [⏰ Set reminders]
   └─ question        → answer from that person's visits + prescriptions (text + voice)

Prescription photo ─→ AI reads it ─→ schedule by time of day + "please double-check"
                     → [✅ Yes, remind me] [❌ Something wrong]

Scheduler (every 15 min) ─→ GET /cron/reminders
   ├─ a slot time just started → one reminder per person to the caregiver, with [✅ Given]
   └─ not given after 90 min  → alert template to the other family member
```

## Project structure

The code is grouped by job, so each part is easy to find and change:

```
mehfil/
├── app/
│   ├── main.py                 # HTTP only: website (/ and /privacy), /webhook, /cron/reminders, /health
│   ├── web/                    # the public website: index.html (home) and privacy.html
│   │
│   ├── core/                   # Basics used everywhere
│   │   ├── config.py           #   settings from environment variables
│   │   ├── security.py         #   checks Meta's webhook signature
│   │   └── clock.py            #   India time
│   │
│   ├── bot/                    # Talking to the user on WhatsApp
│   │   ├── router.py           #   decides what to do with each message (start here)
│   │   ├── commands.py         #   text commands: LISTEN, MEDICINES, TIMES…
│   │   ├── actions.py          #   button taps: replay:12, remind_on:…, taken:40…
│   │   ├── onboarding.py       #   setup: language → consent → name → who you look after → family
│   │   ├── family.py           #   JOIN <code> + family member's language
│   │   ├── parser.py           #   Meta webhook JSON → simple message objects
│   │   ├── replies.py          #   Reply = text, buttons or list menu
│   │   └── send.py             #   send replies and voice notes
│   │
│   ├── features/               # What the bot does
│   │   ├── visits.py           #   voice note → summary + saved recording, listen again, past visits
│   │   ├── questions.py        #   question → answer from visits + medicines
│   │   ├── prescriptions.py    #   photo → schedule → confirm
│   │   ├── people.py           #   people the caregiver looks after + "Who is this for?"
│   │   ├── dispatch.py         #   runs a voice note / photo / question for one person
│   │   ├── reminders.py        #   turn reminders on/off, Given, scheduled job, family alerts
│   │   └── reminder_times.py   #   each user picks their own reminder times
│   │
│   ├── domain/                 # Pure logic (no network, no database): easy to test
│   │   ├── medicines.py        #   cleans medicine data, time choices, which slot is due
│   │   ├── formatting.py       #   summary cards and schedules for WhatsApp
│   │   └── chunking.py         #   splits transcripts for search
│   │
│   ├── i18n/                   # Bot messages, one file per language
│   │   ├── languages.py        #   the 6 languages users can choose
│   │   ├── en.py               #   English (fallback for all languages)
│   │   └── hi.py               #   Hindi
│   │
│   ├── db/                     # Database queries, split by topic
│   │   ├── connection.py
│   │   ├── users.py            #   caregivers, family, duplicates, daily usage
│   │   ├── patients.py         #   the people each caregiver looks after
│   │   ├── visits.py           #   visits, recordings, search
│   │   ├── medicines.py        #   prescriptions and medicines
│   │   └── reminders.py        #   reminder log
│   │
│   ├── services/               # Outside services
│   │   ├── whatsapp.py         #   text, buttons, lists, templates, audio, media
│   │   ├── ai.py               #   speech-to-text, summaries, prescription reading, voice, embeddings
│   │   └── storage.py          #   recordings: Postgres or Supabase Storage
│   │
│   └── prompts.py              # AI instructions ("only what the doctor said or wrote")
│
├── db/schema.sql               # Tables (safe to re-run; also upgrades older installs)
├── tests/
│   ├── test_logic.py           # pure logic
│   ├── test_flows.py           # full conversations with fake WhatsApp, AI and database
│   ├── test_app.py             # HTTP endpoints
│   └── fakes.py                # the fakes
├── .github/workflows/reminders.yml   # free scheduler option
├── .env.example                # all environment variables
├── pyproject.toml              # dependencies + Vercel entrypoint
└── vercel.json                 # 300 s function timeout
```

**How the layers depend on each other:** `main` → `bot` → `features` → `db` / `services` / `domain`. Lower layers never import higher ones, so the pure logic in `domain/` can be tested on its own.

## Setup

### 1. Database (Neon or Supabase, free)
1. Create a project and copy the **pooled** connection string.
2. Open the SQL editor and run `db/schema.sql`.

### 2. Recording storage (optional)
By default recordings are stored in Postgres, which is fine for a pilot. For real users, set `STORAGE_BACKEND=supabase`:
1. In Supabase → **Storage**, create a **private** bucket named `recordings`.
2. Set `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` (service role key, keep it secret) and `SUPABASE_BUCKET`.

### 3. WhatsApp (Meta, free test number)
1. developers.facebook.com → create an app with the **WhatsApp** use case.
2. **WhatsApp → API Setup**: copy the access token and the **Phone Number ID**. Add your own number as a test recipient.
3. **App settings → Basic**: copy the **App Secret**.

### 4. Message templates (needed for reminders)
WhatsApp only allows free-form messages within 24 hours of the user's last message. Reminders are sent by us at fixed times, so they must use **approved templates**. In **WhatsApp Manager → Message templates**, create these in the **Utility** category:

**`medicine_reminder`**: add a **Quick reply** button with the text `✅ Given`.
- English (`en`): `Namaste {{1}} 🙏 It's time for {{2}}'s {{3}} medicines: {{4}}. Please tap Given after they take them.`
- Hindi (`hi`): `नमस्ते {{1}} 🙏 {{2}} की {{3}} की दवा का समय हो गया है: {{4}}। दवा देने के बाद कृपया Given दबाएँ।`

**`missed_dose_alert`**
- English (`en`): `Medicine alert: {{1}}'s {{2}} medicines ({{3}}) have not been marked as given. Please check.`
- Hindi (`hi`): `दवा सूचना: {{1}} की {{2}} की दवा ({{3}}) देने की पुष्टि नहीं हुई है। कृपया पता कर लें।`

(WhatsApp may reject templates that start or end with a variable, so keep some words before `{{1}}` and after the last variable.)

Example values for review: reminder `{{1}}` = Priya (caregiver), `{{2}}` = Papa, `{{3}}` = Morning, `{{4}}` = Metformin 500 mg (after food); alert `{{1}}` = Papa, `{{2}}` = Morning, `{{3}}` = Metformin 500 mg.
List the template languages you created in `TEMPLATE_LANGUAGES` (default `en,hi`). Patients and family members whose language has no template get the English one. Create the Hindi `missed_dose_alert` too if family members choose Hindi.

### 5. Run locally
```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env        # fill in your keys
set -a && source .env && set +a
uvicorn app.main:app --reload
```
In another terminal: `ngrok http 8000`. Then in **WhatsApp → Configuration**:
- Callback URL: `https://<your-ngrok-link>/webhook`
- Verify token: your `VERIFY_TOKEN`
- Subscribe to the **messages** field

Send "Hi" to your test number. To test reminders by hand:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:8000/cron/reminders
```

### 6. Run tests
```bash
pytest
```

## Deploy on Vercel

1. Push to GitHub, then on vercel.com → **Add New Project** → import the repo.
2. Add every key from `.env.example` under **Settings → Environment Variables**. Keep `SKIP_SIGNATURE_CHECK=false`.
3. Deploy. Webhook: `https://<your-project>.vercel.app/webhook`. Update it in Meta's **WhatsApp → Configuration**.

### Scheduler for reminders
Vercel's free plan only allows cron jobs once a day, so use a free outside scheduler that calls the app every 15 minutes:

- **Option A: cron-job.org (more punctual).** Create a job for `https://<your-project>.vercel.app/cron/reminders`, every 15 minutes, with the request header `Authorization: Bearer <CRON_SECRET>`.
- **Option B: GitHub Actions.** `.github/workflows/reminders.yml` is included. Add repository secrets `APP_URL` and `CRON_SECRET`. GitHub can delay scheduled runs at busy times, which is why reminders are allowed up to `REMINDER_WINDOW_MINUTES` (60) late.

Note: Vercel's free Hobby plan is for non-commercial personal use only. Move to a paid plan before charging users.

## Website

The same Vercel app serves a one-page website at `/` and a privacy policy at `/privacy`. Meta checks that your WhatsApp display name matches a real website, and the privacy policy is needed for the WhatsApp Business account. Set `PUBLIC_WHATSAPP_NUMBER` and `CONTACT_EMAIL`, then point your domain (e.g. your-domain.in) at the Vercel project in **Vercel → Settings → Domains**.

The privacy policy in `app/web/privacy.html` is a template that matches how the code works. Review it before going public, and update it whenever you change what data you keep or which services you use.

## Bot commands

| Send | What happens |
|---|---|
| Voice note of the doctor | Summary card + voice note + saved recording (asks who it's for if needed) |
| Voice or text question | Answer from that person's visits and prescriptions |
| Photo of prescription | Medicine schedule + offer to set reminders |
| `ADD PERSON` | Add someone else you look after |
| `LISTEN` | Hear the last doctor recording again |
| `MY VISITS` | List of past visits (with names); tap one to see it again |
| `MEDICINES` | Everyone's medicines and reminder times |
| `TIMES` | Change your reminder times (tap a slot, then a time) |
| `GIVEN` (or tap ✅ Given) | Mark the latest reminder as given |
| `STOP REMINDERS` | Turn off all reminders |
| `LANGUAGE` | Change language |
| `HELP` | How to use the bot |
| `DELETE MY DATA` | Delete everything for everyone you added (asks to confirm) |
| `JOIN <code>` | (Other family member) connect to a caregiver |

## Important notes

- **Safety.** Prompts tell the AI to repeat only what the doctor said or wrote, and to list anything unclear. Prescription readings always show a "check with your chemist" warning, and reminders only start after the user confirms. Handwriting recognition makes mistakes, so test with many real prescriptions before trusting it.
- **Privacy.** Recordings and prescription data are health information. The prescription photo isn't stored, only what was read from it. Recordings are stored so users can replay them. `DELETE MY DATA` removes everything. Ask the doctor before recording, and add a privacy policy page before going live.
- **Recording storage.** With `STORAGE_BACKEND=postgres`, audio sits in the `recordings` table, about 1 MB per 10 minutes of voice note, so Neon's free storage fills up after a few hundred visits. Switch to `supabase` for real users. `DELETE MY DATA` deletes the stored files too.
- **Costs.** `DAILY_AI_LIMIT` (default 30) caps voice notes, photos and questions per caregiver per day. Commands, reminders and "Who is this for?" taps don't count.
- **Caregiver mode.** A `user` is the caregiver on WhatsApp; `patients` are the people they look after (up to 10). Visits, prescriptions, medicines, reminders and "ask later" search are all per patient, so answers about Papa never use Mummy's records.
- **Long recordings.** A very long visit means more time for speech-to-text and the summary. Vercel's limit is 300 s per request. If that becomes a problem, move processing to a background queue.
- **Duplicates.** WhatsApp may resend a webhook. `processed_messages` makes sure each message is handled once, and `reminder_log` makes sure each reminder is sent once per slot per day.
- **Family copy of summaries** is written in the family member's chosen language. It's a free-form message, so it only arrives if the family member messaged the bot in the last 24 hours. For reliable delivery, add a template for it too.
- **AI provider.** `app/services/ai.py` uses an OpenAI-compatible API. Model names come from environment variables, so check your provider's current models. `VISION_MODEL` must accept images. For better Indian-language speech, swap `transcribe` and `speak` to Sarvam AI or Bhashini.
- **Voice notes.** Replies are sent as OGG/Opus so they look like normal WhatsApp voice notes, with MP3 as a fallback.
- **Translations.** Bot messages exist in English and Hindi. To add Tamil, copy `app/i18n/hi.py` to `ta.py`, translate the values (keep the `{placeholders}`), and register it in `app/i18n/__init__.py`. Tests check that keys and placeholders match English. Have a native speaker check the text.

## Next ideas
- Background queue for very long recordings (beyond Vercel's 300 s limit)
- Voice-call reminders straight to the elderly person's basic phone ("Press 1 after taking it")
- Caretaker / maid instructions
- Weekly "medicines taken" report for the family
- Tamil, Telugu, Marathi and Bengali message files
