import { randomInt } from 'node:crypto';
import { env } from '../config/env';
import { t, type Language } from '../i18n/messages';
import { Family } from '../models/Family';
import { User, type UserDoc } from '../models/User';

// Families: create one, join one with a code, and add a parent by phone number.

// No 0/O or 1/I/L: codes are read out over the phone and typed by elders.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const DUPLICATE_KEY = 11000;

function newCode(): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
  ).join('');
}

/** Creates a family for this person (if they have none) and returns its code. */
export async function ensureFamily(user: UserDoc): Promise<string> {
  if (user.familyId) {
    const existing = await Family.findById(user.familyId);
    if (existing) return existing.code;
  }
  // A clash is very unlikely (31^6 ≈ 900 million codes), but retry rather than fail.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const family = await Family.create({ code: newCode(), createdBy: user.waId });
      user.familyId = family._id;
      await user.save();
      return family.code;
    } catch (err) {
      if ((err as { code?: number }).code !== DUPLICATE_KEY) throw err;
    }
  }
  throw new Error('Could not create a unique family code');
}

export type JoinResult = 'joined' | 'bad_code' | 'already_in_family';

export async function joinFamily(user: UserDoc, code: string): Promise<JoinResult> {
  const family = await Family.findOne({ code: code.toUpperCase() });
  if (!family) return 'bad_code';
  const oldFamilyId = user.familyId;
  if (oldFamilyId && !oldFamilyId.equals(family._id)) {
    // Moving is allowed only out of a family nobody else is in yet (for example, a
    // family member who set up their own before a sibling sent them a code).
    const others = await User.countDocuments({ familyId: oldFamilyId, _id: { $ne: user._id } });
    if (others > 0) return 'already_in_family';
    await Family.deleteOne({ _id: oldFamilyId });
  }
  user.familyId = family._id;
  await user.save();
  return 'joined';
}

/** "9876543210", "+91 98765 43210" or "919876543210" → "919876543210"; null if not valid. */
export function parseIndianMobile(text: string): string | null {
  const digits = text.replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  if (/^0[6-9]\d{9}$/.test(digits)) return `91${digits.slice(1)}`;
  return null;
}

export type AddElderResult = 'added' | 'bad_phone' | 'own_phone' | 'other_family';

/**
 * A family member adds a parent. The parent gets a user record now, and is greeted
 * when they first message the bot (WhatsApp does not let the bot message them first
 * without an approved template).
 */
export async function addElder(
  member: UserDoc,
  elderName: string,
  phoneText: string,
): Promise<AddElderResult> {
  const waId = parseIndianMobile(phoneText);
  if (!waId) return 'bad_phone';
  if (waId === member.waId) return 'own_phone';

  await ensureFamily(member);
  const elder = await User.findOne({ waId });
  if (elder?.familyId && !elder.familyId.equals(member.familyId)) return 'other_family';

  if (elder) {
    // Already uses Mehfil (or was added before): just link them to this family.
    elder.familyId = member.familyId;
    elder.role ??= 'elder';
    await elder.save();
  } else {
    await User.create({
      waId,
      name: elderName,
      language: member.language,
      role: 'elder',
      step: 'invited',
      familyId: member.familyId,
      invitedBy: member.name,
    });
  }
  return 'added';
}

/** A wa.me link the family can forward to the parent, if the bot's number is configured. */
export function botLink(language: Language): string {
  if (!env.BOT_PHONE_NUMBER) return '';
  const greeting = language === 'en' ? 'Namaskar' : language === 'hi' ? 'नमस्ते' : 'नमस्कार';
  return `: https://wa.me/${env.BOT_PHONE_NUMBER}?text=${encodeURIComponent(greeting)}`;
}

export async function familyCodeText(user: UserDoc, language: Language): Promise<string> {
  return t(language, 'familyCode', { code: await ensureFamily(user) });
}
