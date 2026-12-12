import { Schema, model } from 'mongoose';
import { CLAIMS } from '../domain/tambola';

// Family Tambola: one game for the whole family, with Mehfil as the caller. The person who
// starts it (the host) calls the numbers; everyone gets them at the same time, each on
// their own ticket. Every prize can be won once per game, by whoever claims it first.
const playerSchema = new Schema(
  {
    waId: { type: String, required: true },
    ticket: { type: [Number], required: true }, // 27 cells, row by row, 0 = blank
  },
  { _id: false },
);

const winnerSchema = new Schema(
  {
    claim: { type: String, enum: CLAIMS, required: true },
    waId: { type: String, required: true },
  },
  { _id: false },
);

const familyTambolaSchema = new Schema({
  familyId: { type: Schema.Types.ObjectId, ref: 'Family', required: true },
  host: { type: String, required: true }, // waId of the person who started it
  // 'open': waiting for players; 'playing': numbers are being called; 'over'.
  status: { type: String, enum: ['open', 'playing', 'over'], default: 'open' },
  calls: { type: [Number], required: true }, // 1–90 in the order they are called
  called: { type: Number, default: 0 },
  players: { type: [playerSchema], default: [] },
  winners: { type: [winnerSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});
familyTambolaSchema.index({ familyId: 1, createdAt: -1 });

export const FamilyTambola = model('FamilyTambola', familyTambolaSchema);
