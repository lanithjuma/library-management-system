import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  const due = new Date('2026-12-10T12:00:00Z');

  it('returns 0 for a return before the due date', () => {
    expect(calculateFine(due, new Date('2026-12-08T09:00:00Z'), 0.5)).toBe(0);
  });

  it('returns 0 for a return later on the due date itself', () => {
    expect(calculateFine(due, new Date('2026-12-10T23:59:00Z'), 0.5)).toBe(0);
  });

  it('charges the daily rate for each day late', () => {
    expect(calculateFine(due, new Date('2026-12-13T08:00:00Z'), 0.5)).toBe(1.5);
  });

  it('rounds to 2 decimal places', () => {
    expect(calculateFine(due, new Date('2026-12-13T08:00:00Z'), 0.1)).toBe(0.3);
  });

  it('returns 0 when the rate is 0', () => {
    expect(calculateFine(due, new Date('2027-01-10T00:00:00Z'), 0)).toBe(0);
  });

  it('rejects invalid input', () => {
    expect(() => calculateFine(new Date('nope'), due, 0.5)).toThrow(RangeError);
    expect(() => calculateFine(due, due, -1)).toThrow(RangeError);
  });
});
