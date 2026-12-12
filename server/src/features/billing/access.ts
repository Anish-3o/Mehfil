import type { Types } from 'mongoose';
import { env } from '../../config/env';
import type { Reply } from '../../bot/reply';
import { t, type Language } from '../../i18n/messages';
import { Family } from '../../models/Family';
import type { UserDoc } from '../../models/User';
import { istDay } from '../../utils/istDate';
import { formatDayKey } from '../family/birthday';

// The Family plan (Stage 6). With BILLING_ENABLED=false (the default, and the pilot) everyone
// has everything. When it is on, each family gets a free trial of TRIAL_DAYS from the day it
// was made; after that the family features need a paid plan:
//   - family Tambola, the evening Family Pulse card, "no message for days" alerts,
//   - medicine reminders (and missed-dose notes), doctor-visit summaries.
// Solo games, chat, the voice corner, Mehfil Radio, SOS and the scam check stay free.
// To change what is paid, change where requirePlan() and familiesWithPlan() are used.

const DAY_MS = 24 * 60 * 60 * 1000;

export type PlanStatus =
  | { kind: 'off' } // billing is off: everything is free
  | { kind: 'trial' | 'paid' | 'expired'; until: Date };

interface FamilyPlan {
  createdAt?: Date | null;
  paidUntil?: Date | null;
}

export const trialEnd = (family: FamilyPlan) =>
  new Date((family.createdAt?.getTime() ?? 0) + env.TRIAL_DAYS * DAY_MS);

/** Where a family stands: in its trial, paid until a day, or expired. */
export function planStatus(family: FamilyPlan | null, now = Date.now()): PlanStatus {
  if (!env.BILLING_ENABLED) return { kind: 'off' };
  if (!family) return { kind: 'expired', until: new Date(0) };
  const paid = family.paidUntil?.getTime() ?? 0;
  const trial = trialEnd(family).getTime();
  if (paid > now && paid >= trial) return { kind: 'paid', until: new Date(paid) };
  if (trial > now) return { kind: 'trial', until: new Date(trial) };
  if (paid > now) return { kind: 'paid', until: new Date(paid) };
  return { kind: 'expired', until: new Date(Math.max(paid, trial)) };
}

export const hasPlan = (status: PlanStatus) => status.kind !== 'expired';

export async function userPlanStatus(user: UserDoc, now = Date.now()): Promise<PlanStatus> {
  if (!env.BILLING_ENABLED) return { kind: 'off' };
  // The pilot team always has everything, to test.
  if (env.ADMIN_NUMBERS.includes(user.waId)) return { kind: 'off' };
  const family = user.familyId ? await Family.findById(user.familyId) : null;
  return planStatus(family, now);
}

export const formatDate = (date: Date, language: Language) =>
  formatDayKey(istDay(date.getTime()).key, language);

/** Null if the person may use a family feature; otherwise the "this is in the Family plan" reply. */
export async function requirePlan(user: UserDoc, language: Language): Promise<Reply[] | null> {
  const status = await userPlanStatus(user);
  if (hasPlan(status)) return null;
  return [
    {
      text: t(language, 'planNeeded', { inr: env.PRICE_INR_MONTH }),
      buttons: payButtons(language),
    },
  ];
}

export const payButtons = (language: Language) => [
  { id: 'pay:inr', title: t(language, 'btnPayInr', { inr: env.PRICE_INR_MONTH }) },
  { id: 'pay:usd', title: t(language, 'btnPayUsd', { usd: env.PRICE_USD_MONTH }) },
];

/**
 * For scheduled jobs: the families (as id strings) that may get family features, out of
 * these. Null means "all" (billing is off).
 */
export async function familiesWithPlan(
  familyIds: (Types.ObjectId | null | undefined)[],
  now = Date.now(),
): Promise<Set<string> | null> {
  if (!env.BILLING_ENABLED) return null;
  const ids = [...new Set(familyIds.filter(Boolean).map(String))];
  const families = await Family.find({ _id: { $in: ids } });
  return new Set(families.filter((f) => hasPlan(planStatus(f, now))).map((f) => String(f._id)));
}

/** True if `allowed` (from familiesWithPlan) lets this family's people have family features. */
export const allowedFamily = (
  allowed: Set<string> | null,
  familyId: Types.ObjectId | null | undefined,
) => allowed === null || (Boolean(familyId) && allowed.has(String(familyId)));
