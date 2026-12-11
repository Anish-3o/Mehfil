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

export const GAMES = ['kodi', 'mhani', 'antakshari', 'ukhane', 'tambola'] as const;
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
    // Set when the person asked to delete their data and must confirm.
    deleteRequestedAt: Date,
  },
  { timestamps: true },
);

export type UserFields = InferSchemaType<typeof userSchema>;
export type UserDoc = HydratedDocument<UserFields> & { familyId?: Types.ObjectId | null };

export const User = model('User', userSchema);
