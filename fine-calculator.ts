const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Whole days since the Unix epoch, counted on the UTC calendar.
function utcDayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / MS_PER_DAY);
}

/**
 * Fine owed for a returned book.
 *
 * - Days are counted on the UTC calendar, so returning any time on the due date is on time.
 * - Each full calendar day after the due date adds `ratePerDay`.
 * - The result is rounded to 2 decimal places (money).
 *
 * Pure: no I/O and no clock. Throws RangeError on invalid dates or a bad rate.
 */
export function calculateFine(dueDate: Date, returnDate: Date, ratePerDay: number): number {
  if (Number.isNaN(dueDate.getTime()) || Number.isNaN(returnDate.getTime())) {
    throw new RangeError('dueDate and returnDate must be valid dates');
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a non-negative number');
  }

  const daysLate = utcDayNumber(returnDate) - utcDayNumber(dueDate);
  if (daysLate <= 0) return 0;

  return Math.round(daysLate * ratePerDay * 100) / 100;
}
