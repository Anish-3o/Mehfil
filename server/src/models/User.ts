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

export const GAMES = ['kodi', 'mhani'] as const;
export type GameKind = (typeof GAMES)[number];

const activeGameSchema = new Schema(
  {
    game: { type: String, enum: GAMES, required: true },
    itemId: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now },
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
    // A riddle or proverb waiting for an answer.
    activeGame: { type: activeGameSchema, default: undefined },
    // Recently played item ids, so the same riddle does not come back too soon.
    recentItems: { type: [String], default: [] },
    points: { type: Number, default: 0 },
    // Set when the person asked to delete their data and must confirm.
    deleteRequestedAt: Date,
  },
  { timestamps: true },
);

export type UserFields = InferSchemaType<typeof userSchema>;
export type UserDoc = HydratedDocument<UserFields> & { familyId?: Types.ObjectId | null };

export const User = model('User', userSchema);
