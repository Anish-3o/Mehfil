import { Schema, model } from 'mongoose';

export const MOODS = ['good', 'okay', 'low'] as const;
export type Mood = (typeof MOODS)[number];

// The quiet mood check: how an elder seemed in a chat message. A hint for the family
// (Family Pulse, Stage 2), never a diagnosis.
const moodNoteSchema = new Schema({
  waId: { type: String, required: true },
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  mood: { type: String, enum: MOODS, required: true },
  // True when the message mentioned a health or safety worry, or deep loneliness.
  concern: { type: Boolean, default: false },
  // A few words in English for the family summary, e.g. "mentioned knee pain".
  note: { type: String, maxlength: 200 },
  createdAt: { type: Date, default: Date.now },
});
moodNoteSchema.index({ waId: 1, createdAt: -1 });

export const MoodNote = model('MoodNote', moodNoteSchema);
