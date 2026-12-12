import { Schema, model } from 'mongoose';

// A family: one or more elders plus the children and grandchildren who care about them.
// People join with the family's short code ("JOIN K7M2QX").
const familySchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    createdBy: { type: String, required: true }, // waId of the person who created it
    // Family plan (Stage 6): paid up to this time. The free trial runs from createdAt.
    paidUntil: Date,
    // IST day the plan ends on, once the family has been told it ends soon (told once).
    renewalNoticeFor: String,
  },
  { timestamps: true },
);

export const Family = model('Family', familySchema);
