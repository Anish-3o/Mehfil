import { Schema, model } from 'mongoose';

// A walk (for the Virtual Wari) or a 5-minute yoga session, by one person on one IST day.
const exerciseSchema = new Schema({
  waId: { type: String, required: true },
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  kind: { type: String, enum: ['walk', 'yoga'], required: true },
  day: { type: String, required: true }, // IST day, "2026-12-12"
  km: { type: Number, default: 0 },
  minutes: Number,
  routine: String, // yoga: the routine's id
  createdAt: { type: Date, default: Date.now },
});
exerciseSchema.index({ familyId: 1, kind: 1 });
exerciseSchema.index({ waId: 1, kind: 1, day: 1 });

export const Exercise = model('Exercise', exerciseSchema);
