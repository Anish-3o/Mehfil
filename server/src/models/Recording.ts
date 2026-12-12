import { Schema, model } from 'mongoose';

// The audio of a voice note worth keeping: an Ovi, a recipe, an answer to a grandchild, a
// time capsule. WhatsApp deletes media after a while, so Mehfil keeps its own copy.
// Kept apart from Keepsake and Capsule so lists never load the audio.
// For the pilot the bytes live in MongoDB (a voice note is usually 50–500 KB). Before launch,
// move them to a file store such as S3 or Cloudflare R2 (see README, Known limits).
export const MAX_RECORDING_BYTES = 15 * 1024 * 1024; // MongoDB documents stop at 16 MB

const recordingSchema = new Schema({
  waId: { type: String, required: true }, // whose voice
  data: { type: Buffer, required: true },
  mimeType: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
recordingSchema.index({ waId: 1 });

export const Recording = model('Recording', recordingSchema);
