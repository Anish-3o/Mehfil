import { Schema, model } from 'mongoose';
import { GAMES } from './User';

// One finished riddle or proverb. Used for scores now, and for the family leaderboard
// and the gentle memory trend later (see MEHFIL_PLAN.md).
const gameResultSchema = new Schema({
  waId: { type: String, required: true },
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  game: { type: String, enum: GAMES, required: true },
  itemId: { type: String, required: true },
  correct: { type: Boolean, required: true },
  attempts: { type: Number, required: true },
  points: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});
gameResultSchema.index({ waId: 1, createdAt: -1 });

export const GameResult = model('GameResult', gameResultSchema);
