import { Schema, model, type HydratedDocument, type InferSchemaType, type Types } from 'mongoose';

// Where a person is in the setup conversation. 'done' means fully set up.
export const STEPS = [
  'language', // choose मराठी / हिंदी / English
  'consent', // agree to what we store
  'name', // tell us your name
  'role', // is Mehfil for you, or for a parent?
  'elder_name', // family member: what do you call your parent?
  'elder_phone', // family member: parent's WhatsApp number
  'invited', // added by a family member, has not replied yet
  'done',
] as const;
export type Step = (typeof STEPS)[number];

// 'ftambola' is family Tambola: one caller for the whole family (features/games/familyTambola.ts).
export const GAMES = ['kodi', 'mhani', 'antakshari', 'ukhane', 'tambola', 'ftambola'] as const;
export type GameKind = (typeof GAMES)[number];

// The game in progress. Each game uses only some of the fields.
const activeGameSchema = new Schema(
  {
    game: { type: String, enum: GAMES, required: true },
    startedAt: { type: Date, default: Date.now },
    // Tries on the current question (kodi, mhani, ukhane) or the current letter (antakshari).
    attempts: { type: Number, default: 0 },
    // Points earned so far in this game (antakshari, tambola).
    score: { type: Number, default: 0 },
    // kodi, mhani: the question being asked.
    itemId: String,
    // antakshari: the sound the next song must start with ("l" for ल), the songs already
    // sung this round, and how many the person has sung.
    letter: String,
    used: { type: [String], default: undefined },
    turns: Number,
    // tambola: the ticket (27 cells, row by row, 0 = blank), the order numbers are
    // called in, how many have been called, and the prizes already claimed.
    ticket: { type: [Number], default: undefined },
    calls: { type: [Number], default: undefined },
    called: Number,
    claims: { type: [String], default: undefined },
    // ftambola: the family game this person is playing in (models/FamilyTambola.ts).
    roomId: { type: Schema.Types.ObjectId, ref: 'FamilyTambola' },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    // WhatsApp ID: the phone number with country code, digits only (e.g. 919876543210).
    waId: { type: String, required: true, unique: true },
    name: { type: String, trim: true, maxlength: 40 },
    language: { type: String, enum: ['mr', 'hi', 'en'] },
    role: { type: String, enum: ['elder', 'family'] },
    step: { type: String, enum: STEPS, default: 'language' },
    consentAt: Date,
    familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
    // Name of the family member who added this elder (shown in the first greeting).
    invitedBy: String,
    // A "JOIN <code>" sent before setup finished; used once setup is done.
    pendingFamilyCode: String,
    // While a family member is adding a parent: the name they gave.
    draftElderName: String,
    // The game being played, if any.
    activeGame: { type: activeGameSchema, default: undefined },
    // Recently played item ids, so the same riddle does not come back too soon.
    recentItems: { type: [String], default: [] },
    points: { type: Number, default: 0 },
    // When this person last wrote to us. WhatsApp lets the bot send free messages only
    // within 24 hours of it; after that, only approved templates (see bot/notify.ts).
    lastInboundAt: Date,
    // "Send a message to family": the next message goes to these people (until `until`).
    relay: {
      type: new Schema({ to: [String], until: Date }, { _id: false }),
      default: undefined,
    },
    // Elders: this week's family question, waiting for an answer.
    pendingQuestion: {
      type: new Schema({ id: String, askedAt: Date }, { _id: false }),
      default: undefined,
    },
    askedQuestions: { type: [String], default: [] },
    // Elders: when the family last got the evening Family Pulse card about them.
    lastPulseAt: Date,
    // Day and month of birth (no year), for birthday reminders.
    birthday: {
      type: new Schema({ day: Number, month: Number }, { _id: false }),
      default: undefined,
    },
    // "My birthday": the next message is taken as the birthday of `for` (this person, or an
    // elder in their family), until `until`. `tries` counts replies that were not a date.
    pendingBirthday: {
      type: new Schema({ for: String, until: Date, tries: Number }, { _id: false }),
      default: undefined,
    },
    // IST day ("2026-12-12") of the last birthday notice about this person, so a job that
    // runs twice does not send it twice.
    birthdayNoticeOn: String,
    // IST day this person last got the riddle of the day.
    dailyRiddleOn: String,
    // IST day this person last got a festival greeting (culture/festivals.ts).
    festivalOn: String,
    // The year whose Year in Review this person got on 31 December.
    yearReviewFor: Number,
    // Elders: how far the "no message for days" alerts to family have gone (0, 1 or 2; see
    // domain/inactivity.ts). Back to 0 when they write again.
    inactivityLevel: { type: Number, default: 0 },
    // A feature waiting for this person's next message: recording an Ovi, telling a recipe,
    // asking or answering Aaji, a time capsule, a dish cooked (features/voice/); a medicine's
    // name, a prescription photo, a message to check for a scam, a walk, what the doctor said
    // (features/care/).
    // `step` says which message comes next; the other fields are what was chosen so far.
    draft: {
      type: new Schema(
        {
          kind: {
            type: String,
            enum: [
              'heritage',
              'recipe',
              'ask',
              'answer',
              'capsule',
              'cooked',
              'dedication',
              'medicine',
              'prescription',
              'scam',
              'walk',
              'visit',
            ],
            required: true,
          },
          step: String,
          category: String, // heritage: ovi, abhang, story, poem
          title: String, // recipe: the dish; medicine: its name and dose
          to: String, // ask, capsule: who it is for; medicine, prescription, visit: the patient
          keepsakeId: String, // answer, cooked
          deliverOn: String, // capsule: IST day
          until: { type: Date, required: true },
        },
        { _id: false },
      ),
      default: undefined,
    },
    // Elders: IST day of the last weekly "share your voice" nudge.
    voicePromptOn: String,
    // Medicine reminder times ("HH:MM", IST) this person chose; the rest are the defaults
    // in domain/medicines.ts.
    medTimes: {
      type: new Schema(
        { morning: String, afternoon: String, evening: String, night: String },
        { _id: false },
      ),
      default: undefined,
    },
    // Pilot feedback: which automatic asks were sent ('week1', 'week3'), and, after a rating,
    // the Feedback id that the next message (a comment) belongs to, until `until`.
    feedbackAsked: { type: [String], default: [] },
    pendingFeedback: {
      type: new Schema({ id: String, until: Date }, { _id: false }),
      default: undefined,
    },
    // Set when the person asked to delete their data and must confirm.
    deleteRequestedAt: Date,
  },
  { timestamps: true },
);

export type UserFields = InferSchemaType<typeof userSchema>;
export type UserDoc = HydratedDocument<UserFields> & { familyId?: Types.ObjectId | null };

export const User = model('User', userSchema);
