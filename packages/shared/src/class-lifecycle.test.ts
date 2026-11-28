import { describe, expect, it } from 'vitest';
import { timeAllows } from './class-lifecycle.js';

// A fake class, 10:00–11:30.
const cls = { scheduledStart: '2030-08-20T10:00:00Z', scheduledEnd: '2030-08-20T11:30:00Z' };
const at = (hhmm: string) => new Date(`2030-08-20T${hhmm}:00Z`);

describe('which class actions the clock still allows (for showing buttons)', () => {
  it('start: from 15 minutes before the start until the scheduled end', () => {
    expect(timeAllows('start', cls, at('09:44'))).toBe(false);
    expect(timeAllows('start', cls, at('09:45'))).toBe(true);
    expect(timeAllows('start', cls, at('11:29'))).toBe(true);
    expect(timeAllows('start', cls, at('11:30'))).toBe(false);
    expect(timeAllows('start', cls, new Date('2030-08-23T09:00:00Z'))).toBe(false); // days later
  });

  it('opening attendance, resuming and reinstating: until the scheduled end', () => {
    for (const action of ['openAttendance', 'resume', 'liftHold', 'reinstate'] as const) {
      expect(timeAllows(action, cls, at('11:29'))).toBe(true);
      expect(timeAllows(action, cls, at('11:30'))).toBe(false);
    }
  });

  it('delay: only while some delay of 5 minutes or more still leaves 30 minutes of class', () => {
    expect(timeAllows('delay', cls, at('09:00'))).toBe(true);
    expect(timeAllows('delay', cls, at('10:59'))).toBe(true); // a delay to 11:00 leaves 30 minutes
    expect(timeAllows('delay', cls, at('11:00'))).toBe(false);
    expect(timeAllows('reviewPostpone', cls, at('11:00'))).toBe(false);
  });

  it('a held decision only after the start; actions without a time rule are always allowed', () => {
    expect(timeAllows('reviewHeld', cls, at('09:59'))).toBe(false);
    expect(timeAllows('reviewHeld', cls, at('10:00'))).toBe(true);
    expect(timeAllows('cancel', cls, at('23:00'))).toBe(true);
  });
});
