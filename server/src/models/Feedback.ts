import { Schema, model } from 'mongoose';

export const RATINGS = ['love', 'ok', 'dislike'] as const;
export type Rating = (typeof RATINGS)[number];

// What pilot users think of Mehfil: a one-tap rating (😍 🙂 🙁), asked after 1 and 3 weeks
// or any time with "feedback", plus anything they want to add (typed, or a voice note's text).
const feedbackSchema = new Schema({
  waId: { type: String, required: true },
  role: { type: String, enum: ['elder', 'family'] },
  rating: { type: String, enum: RATINGS, required: true },
  comment: { type: String, maxlength: 2000 },
  createdAt: { type: Date, default: Date.now },
});
feedbackSchema.index({ createdAt: -1 });

export const Feedback = model('Feedback', feedbackSchema);
