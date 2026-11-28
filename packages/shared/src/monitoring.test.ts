import { describe, expect, it } from 'vitest';
import { reportWindowOpen } from './monitoring.js';

// A fake class, 10:00–11:30.
const cls = { scheduledStart: '2030-08-20T10:00:00Z', scheduledEnd: '2030-08-20T11:30:00Z' };
const at = (hhmm: string) => new Date(`2030-08-20T${hhmm}:00Z`);

describe('when problems can be reported (for showing the button)', () => {
  it('opens 30 minutes before the start and closes at the scheduled end', () => {
    expect(reportWindowOpen(cls, at('09:29'))).toBe(false);
    expect(reportWindowOpen(cls, at('09:30'))).toBe(true);
    expect(reportWindowOpen(cls, at('11:29'))).toBe(true);
    expect(reportWindowOpen(cls, at('11:30'))).toBe(false);
    expect(reportWindowOpen(cls, new Date('2030-08-23T09:00:00Z'))).toBe(false); // days later
  });

  it('counts from the expected start of a delayed class', () => {
    const delayed = { ...cls, expectedStart: '2030-08-20T10:40:00Z' };
    expect(reportWindowOpen(delayed, at('10:09'))).toBe(false);
    expect(reportWindowOpen(delayed, at('10:10'))).toBe(true);
  });
});
