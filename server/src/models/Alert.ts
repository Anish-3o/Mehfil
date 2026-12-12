import { Schema, model } from 'mongoose';

// A record of every alert sent to a family (SOS, or days without a message), so we can
// see who was told, and how, if something goes wrong.
const alertSchema = new Schema({
  waId: { type: String, required: true }, // the person the alert is about
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  kind: { type: String, enum: ['sos', 'inactive'], required: true },
  // 'inactive': the level reached (domain/inactivity.ts).
  level: Number,
  // How many family members got it straight away, by template, or not at all.
  sent: { type: Number, default: 0 },
  templated: { type: Number, default: 0 },
  skipped: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});
alertSchema.index({ familyId: 1, createdAt: -1 });

export const Alert = model('Alert', alertSchema);
