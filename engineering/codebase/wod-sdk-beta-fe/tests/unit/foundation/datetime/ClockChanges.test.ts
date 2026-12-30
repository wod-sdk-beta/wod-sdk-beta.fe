import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addDays,
  differenceInHours,
  differenceInMinutes,
  differenceInSeconds,
  differenceInWeeks,
  differenceInYears,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  startOfDay,
} from '@src/foundation/datetime';

beforeEach(() => {
  // Santiago changes the clock at midnight: 6 Sep 2026 starts at 01:00, and 4 Apr 2026 ends on its 25th hour.
  vi.stubEnv('TZ', 'America/Santiago');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('a day whose midnight the clock skips', () => {
  it('stays in the list of days, and so does the last one', () => {
    const days = eachDayOfInterval(new Date(2026, 8, 5, 12), new Date(2026, 8, 8, 9));
    expect(days.map((day) => day.getDate())).toEqual([5, 6, 7, 8]);
    expect(days.map((day) => day.getHours())).toEqual([0, 1, 0, 0]);
  });

  it('starts right after the day before ends', () => {
    const saturday = new Date(2026, 8, 5, 12);
    expect(endOfDay(saturday).getTime() + 1).toBe(startOfDay(addDays(saturday, 1)).getTime());
  });
});

describe('a day whose last hour the clock repeats', () => {
  const saturday = (): Date => new Date(2026, 3, 4, 12);

  it('ends on the last millisecond before the next day', () => {
    expect(endOfDay(saturday()).getTime() + 1).toBe(new Date(2026, 3, 5).getTime());
  });

  it('holds its second 23:30', () => {
    const second = new Date(new Date(2026, 3, 5).getTime() - 30 * 60_000);
    expect(second.getHours()).toBe(23);
    expect(endOfDay(second).getTime()).toBeGreaterThan(second.getTime());
  });

  it('ends a week that starts on Sunday', () => {
    expect(endOfWeek(saturday(), 0).getTime() + 1).toBe(new Date(2026, 3, 5).getTime());
  });
});

describe('the end of a month and a year', () => {
  it('is the last millisecond before the next one', () => {
    expect(endOfMonth(new Date(2026, 0, 31, 23, 30)).getTime() + 1).toBe(new Date(2026, 1, 1).getTime());
    expect(endOfYear(new Date(2026, 5, 15)).getTime() + 1).toBe(new Date(2027, 0, 1).getTime());
  });
});

describe('a difference under one unit', () => {
  it('is 0 and never -0', () => {
    const now = new Date(2026, 4, 20, 12);
    const before = new Date(now.getTime() - 400);
    expect(differenceInSeconds(now, before)).toBe(0);
    expect(differenceInMinutes(now, before)).toBe(0);
    expect(differenceInHours(now, before)).toBe(0);
    expect(differenceInWeeks(now, addDays(now, -3))).toBe(0);
    expect(differenceInYears(now, addDays(now, -60))).toBe(0);
  });
});
