import { Schema, model } from 'mongoose';

// An ukhana someone said in the Ukhane game, shared with their family, who vote for it with
// 1 to 3 stars. Each star is a point for the person who said it, and every Sunday the
// family hears whose ukhana got the most stars that week.
const voteSchema = new Schema(
  {
    waId: { type: String, required: true }, // who voted
    stars: { type: Number, min: 1, max: 3, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const ukhanaSchema = new Schema({
  waId: { type: String, required: true }, // who said it
  familyId: { type: Schema.Types.ObjectId, ref: 'Family', required: true },
  text: { type: String, required: true, maxlength: 1000 },
  // Claude's score (1–10) from the game.
  score: { type: Number, required: true },
  votes: { type: [voteSchema], default: [] },
  // When the Sunday "best ukhana" was announced with this one in the running.
  awardedAt: Date,
  createdAt: { type: Date, default: Date.now },
});
ukhanaSchema.index({ familyId: 1, createdAt: -1 });

export const Ukhana = model('Ukhana', ukhanaSchema);
