import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  cn,
  formatRelativeTime,
  formatDate,
  getDaysUntil,
  getGreeting,
  formatCurrentDate,
  getInitials,
  clampPercent,
} from '@/utils';

describe('cn (class merging)', () => {
  it('merges class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });
  it('handles conditional classes', () => {
    expect(cn('base', false && 'skipped', 'included')).toBe('base included');
  });
  it('deduplicates tailwind utilities', () => {
    const result = cn('p-2', 'p-4');
    expect(result).toBe('p-4');
  });
  it('handles undefined and null', () => {
    expect(cn(undefined, null, 'valid')).toBe('valid');
  });
});

describe('formatRelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-29T10:00:00Z'));
  });

  it('returns "just now" for < 60 seconds', () => {
    const ts = new Date(Date.now() - 30_000).toISOString();
    expect(formatRelativeTime(ts)).toBe('just now');
  });
  it('returns minutes ago for < 1 hour', () => {
    const ts = new Date(Date.now() - 5 * 60_000).toISOString();
    expect(formatRelativeTime(ts)).toBe('5m ago');
  });
  it('returns hours ago for < 24 hours', () => {
    const ts = new Date(Date.now() - 3 * 3600_000).toISOString();
    expect(formatRelativeTime(ts)).toBe('3h ago');
  });
  it('returns "yesterday" for exactly 1 day', () => {
    const ts = new Date(Date.now() - 25 * 3600_000).toISOString();
    expect(formatRelativeTime(ts)).toBe('yesterday');
  });
  it('returns days for 2-6 days', () => {
    const ts = new Date(Date.now() - 3 * 86400_000).toISOString();
    expect(formatRelativeTime(ts)).toBe('3d ago');
  });
});

describe('formatDate', () => {
  it('formats a date string to readable format', () => {
    const result = formatDate('2026-11-29');
    expect(result).toContain('Nov');
    expect(result).toContain('29');
    expect(result).toContain('2026');
  });
});

describe('getDaysUntil', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
  });

  it('returns positive days for future dates', () => {
    expect(getDaysUntil('2026-12-01')).toBe(2);
  });
  it('returns 0 for today', () => {
    expect(getDaysUntil('2026-11-29')).toBe(0);
  });
  it('returns negative days for past dates', () => {
    expect(getDaysUntil('2026-11-27')).toBe(-2);
  });
});

describe('getGreeting', () => {
  it('returns "Good morning" before noon', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-29T08:00:00'));
    expect(getGreeting()).toBe('Good morning');
  });
  it('returns "Good afternoon" between 12 and 17', () => {
    vi.setSystemTime(new Date('2026-11-29T14:00:00'));
    expect(getGreeting()).toBe('Good afternoon');
  });
  it('returns "Good evening" after 17', () => {
    vi.setSystemTime(new Date('2026-11-29T20:00:00'));
    expect(getGreeting()).toBe('Good evening');
  });
});

describe('formatCurrentDate', () => {
  it('returns a non-empty string', () => {
    const result = formatCurrentDate();
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});

describe('getInitials', () => {
  it('returns initials for two-word name', () => {
    expect(getInitials('John Doe')).toBe('JD');
  });
  it('returns single initial for one-word name', () => {
    expect(getInitials('Alice')).toBe('A');
  });
  it('handles three-word names (takes first two)', () => {
    expect(getInitials('Alice Bob Charlie')).toBe('AB');
  });
  it('uppercases result', () => {
    expect(getInitials('john doe')).toBe('JD');
  });
});

describe('clampPercent', () => {
  it('clamps values below 0 to 0', () => {
    expect(clampPercent(-10)).toBe(0);
  });
  it('clamps values above 100 to 100', () => {
    expect(clampPercent(150)).toBe(100);
  });
  it('passes through values in range', () => {
    expect(clampPercent(50)).toBe(50);
    expect(clampPercent(0)).toBe(0);
    expect(clampPercent(100)).toBe(100);
  });
});
