import { Schema, model } from 'mongoose';

// WhatsApp may deliver the same webhook more than once (for example when our reply took a
// while). Each message id is recorded here once, so a repeat delivery is ignored instead of
// answered twice. Records delete themselves after 2 days (TTL index), as in the Python code.
const processedMessageSchema = new Schema({
  _id: { type: String, required: true }, // WhatsApp message id
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 2 },
});

export const ProcessedMessage = model('ProcessedMessage', processedMessageSchema);
