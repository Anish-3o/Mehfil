import { Schema, model } from 'mongoose';

// A voice time capsule: a message from one family member to another, sealed until a day
// ("Open this on your 18th birthday"). The morning job opens it on that day.
const capsuleSchema = new Schema({
  from: { type: String, required: true }, // waId of who recorded it
  fromName: String, // their name when they recorded it
  to: { type: String, required: true }, // waId of who it is for
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  deliverOn: { type: String, required: true }, // IST day, "2031-08-15"
  text: { type: String, maxlength: 4000 },
  recordingId: { type: Schema.Types.ObjectId, ref: 'Recording' },
  // Told by template that it has opened; the message itself comes when they next write.
  announcedAt: Date,
  deliveredAt: Date,
  createdAt: { type: Date, default: Date.now },
});
capsuleSchema.index({ to: 1, deliverOn: 1 });
capsuleSchema.index({ deliverOn: 1, deliveredAt: 1 });

export const Capsule = model('Capsule', capsuleSchema);
