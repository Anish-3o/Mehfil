import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

// A doctor visit: what the doctor said (a voice note, or typed), and Claude's short summary
// of it for the family. Ported from legacy/python/app/features/visits.py.
const visitSchema = new Schema({
  waId: { type: String, required: true }, // the patient (usually an elder)
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  recordedBy: { type: String, required: true },
  transcript: { type: String, maxlength: 20000 },
  recordingId: { type: Schema.Types.ObjectId, ref: 'Recording' },
  // The summary in each language, so everyone in the family reads it in theirs.
  summary: {
    type: new Schema({ mr: String, hi: String, en: String }, { _id: false }),
    required: true,
  },
  // In the language of whoever recorded it.
  foodAdvice: { type: [String], default: [] },
  tests: { type: [String], default: [] },
  nextVisit: String,
  unclear: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
});
visitSchema.index({ waId: 1, createdAt: -1 });

export type VisitDoc = HydratedDocument<InferSchemaType<typeof visitSchema>>;
export const Visit = model('Visit', visitSchema);
