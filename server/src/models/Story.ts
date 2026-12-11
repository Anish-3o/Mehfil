import { Schema, model } from 'mongoose';

// An elder's answer to the family question of the week ("What was your first job?"),
// shared with the family. Kept for the "Year in Review" and family memory book later.
const storySchema = new Schema({
  waId: { type: String, required: true }, // the elder
  familyId: { type: Schema.Types.ObjectId, ref: 'Family' },
  questionId: { type: String, required: true },
  answer: { type: String, required: true, maxlength: 4000 },
  viaVoice: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
storySchema.index({ familyId: 1, createdAt: -1 });

export const Story = model('Story', storySchema);
