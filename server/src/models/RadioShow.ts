import { Schema, model } from 'mongoose';

// Mehfil Radio: one show per family per week, made from that family's own recordings
// (nothing is shared outside the family). The worker plans it, joins the audio with
// ffmpeg, and sends it to everyone in the family on Sunday.
//
// A show is a list of segments. Each has a spoken line (read by Sarvam: "Now, Kamla Aaji
// sings an Ovi"), a recording, or both.
const segmentSchema = new Schema(
  {
    script: String, // spoken by the radio voice
    recordingId: { type: Schema.Types.ObjectId, ref: 'Recording' },
    waId: String, // whose recording (so "delete my data" can remove the show)
    label: String, // one line for the list of what is in the show
  },
  { _id: false },
);

const radioShowSchema = new Schema({
  familyId: { type: Schema.Types.ObjectId, ref: 'Family', required: true },
  week: { type: String, required: true }, // IST day key of the week's Sunday
  language: { type: String, enum: ['mr', 'hi', 'en'], required: true },
  segments: { type: [segmentSchema], default: [] },
  // queued → ready (or failed); 'empty' when there was nothing to play.
  status: { type: String, enum: ['queued', 'ready', 'failed', 'empty'], default: 'queued' },
  recordingId: { type: Schema.Types.ObjectId, ref: 'Recording' }, // the finished show
  error: String,
  deliveredAt: Date,
  createdAt: { type: Date, default: Date.now },
});
radioShowSchema.index({ familyId: 1, week: 1 }, { unique: true });

export const RadioShow = model('RadioShow', radioShowSchema);
