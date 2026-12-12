import { Schema, model } from 'mongoose';

// A farmaish (dedication) for Mehfil Radio: "This week's show is for Aai, who turned 75!".
// Recorded by anyone in the family; it plays at the start of the next Sunday show.
const dedicationSchema = new Schema({
  waId: { type: String, required: true },
  familyId: { type: Schema.Types.ObjectId, ref: 'Family', required: true },
  text: { type: String, maxlength: 1000 },
  recordingId: { type: Schema.Types.ObjectId, ref: 'Recording' },
  createdAt: { type: Date, default: Date.now },
});
dedicationSchema.index({ familyId: 1, createdAt: -1 });

export const Dedication = model('Dedication', dedicationSchema);
