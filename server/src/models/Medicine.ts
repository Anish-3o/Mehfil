import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { FOOD, SLOTS } from '../domain/medicines';

// One medicine someone takes, with the times of day to remind them. Added by the person
// (usually an elder), or by a family member for an elder: typed in, or read from a
// prescription photo. Medicines read from a photo wait (active: false) until someone checks
// them and taps "Correct".
const medicineSchema = new Schema({
  waId: { type: String, required: true }, // who takes it, and gets the reminders
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  addedBy: String, // waId of who added it
  name: { type: String, required: true, maxlength: 80 },
  dose: { type: String, default: '', maxlength: 60 },
  slots: { type: [String], enum: SLOTS, default: [] },
  food: { type: String, enum: FOOD },
  notes: { type: String, maxlength: 120 },
  durationDays: Number,
  startOn: String, // IST day reminders start, "2026-12-12"
  endOn: String, // IST day of the last reminder; none = no end
  active: { type: Boolean, default: false },
  source: { type: String, enum: ['typed', 'prescription', 'visit'], required: true },
  batch: String, // prescription, visit: the medicines read from one photo or visit share this id
  createdAt: { type: Date, default: Date.now },
});
medicineSchema.index({ waId: 1, active: 1 });
medicineSchema.index({ active: 1, startOn: 1 });

export type MedicineDoc = HydratedDocument<InferSchemaType<typeof medicineSchema>>;
export const Medicine = model('Medicine', medicineSchema);
