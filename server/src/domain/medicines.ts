// Medicine schedules: cleaning up what the AI reads from a prescription, reminder times,
// and which reminder is due. Pure logic. Ported from legacy/python/app/domain/medicines.py.

export const SLOTS = ['morning', 'afternoon', 'evening', 'night'] as const;
export type Slot = (typeof SLOTS)[number];
export const FOOD = ['before', 'after', 'with'] as const;
export type Food = (typeof FOOD)[number];

/** Reminder times ("HH:MM", IST) unless a person picks their own. */
export const DEFAULT_TIMES: Record<Slot, string> = {
  morning: '08:00',
  afternoon: '13:00',
  evening: '18:00',
  night: '21:00',
};

const halfHours = (startHour: number, endHour: number): string[] => {
  const out: string[] = [];
  for (let h = startHour; h <= endHour; h++) {
    for (const m of [0, 30]) {
      if (h === endHour && m === 30) continue;
      out.push(`${String(h).padStart(2, '0')}:${m === 0 ? '00' : '30'}`);
    }
  }
  return out;
};

/** Times offered when changing a reminder (a WhatsApp list holds at most 10 rows). */
export const TIME_CHOICES: Record<Slot, string[]> = {
  morning: halfHours(6, 10),
  afternoon: halfHours(12, 16),
  evening: halfHours(16, 20),
  night: halfHours(19, 23),
};

/** Minutes since midnight for "08:30", or null if it is not a time. */
export function parseClock(value: unknown): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
}

/** "8:30 AM", "1:00 PM". */
export function formatClock(clock: string): string {
  const minutes = parseClock(clock) ?? 0;
  const hour = Math.floor(minutes / 60);
  const minute = String(minutes % 60).padStart(2, '0');
  return `${hour % 12 === 0 ? 12 : hour % 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** The default times, with the person's own choices on top. */
export function mergeTimes(
  overrides?: Partial<Record<string, unknown>> | null,
): Record<Slot, string> {
  const merged = { ...DEFAULT_TIMES };
  for (const slot of SLOTS) {
    const value = overrides?.[slot];
    if (typeof value === 'string' && parseClock(value) !== null) merged[slot] = value;
  }
  return merged;
}

// Schedules offered when a medicine is typed in: a short code of slot initials.
export const SCHEDULE_CODES = ['m', 'a', 'e', 'n', 'mn', 'man', 'maen'] as const;

export const scheduleCode = (slots: readonly Slot[]) => slots.map((s) => s[0]).join('');

/** The slots for a code ("mn" = morning and night), or null if it is not one we offer. */
export function slotsOf(code: string): Slot[] | null {
  if (!(SCHEDULE_CODES as readonly string[]).includes(code)) return null;
  return SLOTS.filter((s) => code.includes(s[0]));
}

export interface MedicineInfo {
  name: string;
  dose: string;
  slots: Slot[];
  food: Food | null;
  durationDays: number | null;
  notes: string;
}

function durationDays(value: unknown): number | null {
  if (typeof value === 'boolean' || value === null || value === undefined) return null;
  let days: number;
  if (typeof value === 'number') {
    days = Math.trunc(value);
  } else {
    const match = /\d+/.exec(String(value));
    if (!match) return null;
    days = Number(match[0]);
  }
  return days > 0 && days <= 365 ? days : null;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Keeps only well-formed medicines, with known slot and food values. */
export function normalizeMedicines(raw: unknown): MedicineInfo[] {
  if (!Array.isArray(raw)) return [];
  const out: MedicineInfo[] = [];
  for (const item of raw as Record<string, unknown>[]) {
    if (!item || typeof item !== 'object') continue;
    const name = str(item.name, 80);
    if (!name) continue;
    const given = new Set(
      (Array.isArray(item.slots) ? item.slots : []).map((s) => String(s).trim().toLowerCase()),
    );
    const food = str(item.food, 10).toLowerCase();
    out.push({
      name,
      dose: str(item.dose, 60),
      slots: SLOTS.filter((s) => given.has(s)),
      food: (FOOD as readonly string[]).includes(food) ? (food as Food) : null,
      durationDays: durationDays(item.duration_days ?? item.durationDays),
      notes: str(item.notes, 120),
    });
  }
  return out;
}

/** Medicines taken at a fixed time of day (not "only when needed"). */
export const remindable = <T extends { slots: readonly string[] }>(medicines: T[]) =>
  medicines.filter((m) => m.slots.length > 0);

/**
 * Which slot's reminder should go out at `minutes` past midnight (IST)? Any time within
 * `windowMinutes` after the slot's time counts, so a scheduler that runs late still works.
 */
export function dueSlot(
  minutes: number,
  times: Record<Slot, string>,
  windowMinutes: number,
): Slot | null {
  for (const slot of SLOTS) {
    const start = parseClock(times[slot]);
    if (start !== null && minutes >= start && minutes < start + windowMinutes) return slot;
  }
  return null;
}
