import { Schema, model } from 'mongoose';

// One row per person per day they wrote to Mehfil (IST day), with how many messages and how
// many of them were voice notes. This is what the pilot report counts: who is active each day,
// and who is still coming back after 1, 2 and 3 weeks. No message content is kept here.
const dailyActivitySchema = new Schema({
  waId: { type: String, required: true },
  day: { type: String, required: true }, // "2026-12-12" (IST)
  role: { type: String, enum: ['elder', 'family'] },
  messages: { type: Number, default: 0 },
  voice: { type: Number, default: 0 },
  // Friendly chat replies from Claude today, for the daily limit (DAILY_AI_LIMIT).
  aiReplies: Number,
});
dailyActivitySchema.index({ waId: 1, day: 1 }, { unique: true });
dailyActivitySchema.index({ day: 1 });

export const DailyActivity = model('DailyActivity', dailyActivitySchema);
