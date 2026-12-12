import { Schema, model } from 'mongoose';
import { SLOTS } from '../domain/medicines';

// One medicine reminder: sent once per person, day and slot (the unique index stops a job
// that runs twice from sending it twice), then marked taken, or passed on to the family
// when it is not. Kept for 90 days.
const doseLogSchema = new Schema({
  waId: { type: String, required: true },
  day: { type: String, required: true }, // IST day, "2026-12-12"
  slot: { type: String, enum: SLOTS, required: true },
  medicines: { type: String, default: '' }, // "BP tablet 5 mg, Calcium", as sent
  result: { type: String, enum: ['sent', 'templated', 'skipped'] },
  sentAt: Date,
  takenAt: Date,
  familyNotifiedAt: Date,
  createdAt: { type: Date, default: Date.now, expires: 90 * 24 * 60 * 60 },
});
doseLogSchema.index({ waId: 1, day: 1, slot: 1 }, { unique: true });
doseLogSchema.index({ takenAt: 1, familyNotifiedAt: 1, sentAt: 1 });

export const DoseLog = model('DoseLog', doseLogSchema);
