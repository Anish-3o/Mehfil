import { randomInt } from 'node:crypto';

// Tambola (Housie). A ticket has 3 rows and 9 columns. Each row holds 5 numbers, each
// column at least one. Column 1 holds 1–9, column 2 holds 10–19 … column 9 holds 80–90,
// and numbers go up from top to bottom in a column.

export const ROWS = 3;
export const COLUMNS = 9;
export const NUMBERS_PER_ROW = 5;

export const CLAIMS = ['jaldi5', 'top', 'middle', 'bottom', 'full'] as const;
export type Claim = (typeof CLAIMS)[number];

export const CLAIM_POINTS: Record<Claim, number> = {
  jaldi5: 10, // any 5 numbers
  top: 10,
  middle: 10,
  bottom: 10,
  full: 25, // all 15 numbers
};

type Random = (max: number) => number;

function shuffle<T>(items: T[], random: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

function columnNumbers(column: number): number[] {
  if (column === 0) return range(1, 9);
  if (column === COLUMNS - 1) return range(80, 90);
  return range(column * 10, column * 10 + 9);
}

/** A new ticket: 27 cells, row by row, 0 for a blank cell. */
export function makeTicket(random: Random = randomInt): number[] {
  // Choose 5 columns for each row until every column is used at least once.
  let rowColumns: number[][];
  do {
    rowColumns = Array.from({ length: ROWS }, () =>
      shuffle(range(0, COLUMNS - 1), random).slice(0, NUMBERS_PER_ROW),
    );
  } while (range(0, COLUMNS - 1).some((col) => !rowColumns.some((cols) => cols.includes(col))));

  const ticket = new Array<number>(ROWS * COLUMNS).fill(0);
  for (let col = 0; col < COLUMNS; col++) {
    const rows = range(0, ROWS - 1).filter((row) => rowColumns[row].includes(col));
    const picked = shuffle(columnNumbers(col), random)
      .slice(0, rows.length)
      .sort((a, b) => a - b);
    rows.forEach((row, i) => (ticket[row * COLUMNS + col] = picked[i]));
  }
  return ticket;
}

/** 1 to 90 in random order: the order the numbers are called. */
export function callOrder(random: Random = randomInt): number[] {
  return shuffle(range(1, 90), random);
}

/** The numbers in one row of a ticket (row 0 = top). */
export function rowNumbers(ticket: number[], row: number): number[] {
  return ticket.slice(row * COLUMNS, (row + 1) * COLUMNS).filter((n) => n > 0);
}

export function ticketNumbers(ticket: number[]): number[] {
  return ticket.filter((n) => n > 0);
}

/** True when the claim is complete with the numbers called so far. */
export function claimIsValid(claim: Claim, ticket: number[], called: Set<number>): boolean {
  const all = (numbers: number[]) => numbers.every((n) => called.has(n));
  switch (claim) {
    case 'jaldi5':
      return ticketNumbers(ticket).filter((n) => called.has(n)).length >= 5;
    case 'top':
      return all(rowNumbers(ticket, 0));
    case 'middle':
      return all(rowNumbers(ticket, 1));
    case 'bottom':
      return all(rowNumbers(ticket, 2));
    case 'full':
      return all(ticketNumbers(ticket));
  }
}
