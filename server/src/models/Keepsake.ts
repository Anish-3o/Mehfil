import { Schema, model } from 'mongoose';

// The family treasure (खजिना): what elders share in their own voice, kept for the family.
//   ovi, abhang, story, poem        heritage recordings
//   recipe                          Aajichi Rasoi: a dish and how to make it
//   advice                          Ask Aaji: a family member's question and the elder's answer
export const KEEPSAKE_KINDS = ['ovi', 'abhang', 'story', 'poem', 'recipe', 'advice'] as const;
export type KeepsakeKind = (typeof KEEPSAKE_KINDS)[number];

const cookSchema = new Schema(
  {
    waId: { type: String, required: true }, // who cooked the recipe
    stars: { type: Number, min: 1, max: 3 }, // the elder's rating, once given
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const keepsakeSchema = new Schema({
  waId: { type: String, required: true }, // the elder whose voice it is
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  kind: { type: String, enum: KEEPSAKE_KINDS, required: true },
  // A dish name, the question asked, or the first words of a song or story.
  title: { type: String, required: true, maxlength: 200 },
  // What was said (a voice note's transcript, or typed text). Empty while a question waits.
  text: { type: String, maxlength: 4000 },
  recordingId: { type: Schema.Types.ObjectId, ref: 'Recording' },
  // advice: who asked.
  askedBy: String,
  answeredAt: Date,
  // Family members who tapped ❤️.
  hearts: { type: [String], default: [] },
  // recipe: who cooked it, and how the elder rated it.
  cooks: { type: [cookSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});
keepsakeSchema.index({ familyId: 1, createdAt: -1 });

export const Keepsake = model('Keepsake', keepsakeSchema);
