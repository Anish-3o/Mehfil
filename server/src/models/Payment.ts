import { Schema, model } from 'mongoose';

// A Family plan payment: a Razorpay payment link sent to someone, and whether it was paid.
const paymentSchema = new Schema({
  familyId: { type: Schema.Types.ObjectId, ref: 'Family', required: true },
  waId: { type: String, required: true }, // who asked to pay
  plan: { type: String, enum: ['inr', 'usd'], required: true },
  amount: { type: Number, required: true }, // paise or cents
  currency: { type: String, enum: ['INR', 'USD'], required: true },
  days: { type: Number, required: true },
  linkId: String,
  shortUrl: String,
  status: { type: String, enum: ['created', 'paid'], default: 'created' },
  paymentId: String, // Razorpay's, once paid
  paidAt: Date,
  createdAt: { type: Date, default: Date.now },
});
paymentSchema.index({ linkId: 1 });
paymentSchema.index({ familyId: 1, createdAt: -1 });

export const Payment = model('Payment', paymentSchema);
