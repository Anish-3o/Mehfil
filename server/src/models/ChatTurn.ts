import { Schema, model } from 'mongoose';

// The recent conversation, so Mehfil remembers what was said ("How was your knee yesterday?").
// Turns delete themselves after 30 days (TTL index); only the last few are sent to the AI.
const chatTurnSchema = new Schema({
  waId: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});
chatTurnSchema.index({ waId: 1, createdAt: -1 });

export const ChatTurn = model('ChatTurn', chatTurnSchema);
