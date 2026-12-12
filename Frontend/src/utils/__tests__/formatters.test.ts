// Unit tests for INR currency formatting, date formatting, past checks, and seat health levels.
import { describe, expect, it } from 'vitest';
import {
  formatDateTime,
  formatINR,
  getSeatAvailabilityState,
  isEventPast,
} from '../formatters';

describe('formatters utilities', () => {
  it('formats numbers in Indian Rupee (en-IN) currency', () => {
    expect(formatINR(1499)).toContain('1,499');
    expect(formatINR(1499)).toContain('₹');
    expect(formatINR(100000)).toContain('1,00,000');
  });

  it('detects past vs future event dates accurately', () => {
    const fixedNow = new Date('2026-12-12T12:00:00.000Z').getTime();
    expect(isEventPast('2026-12-12T11:59:59.000Z', fixedNow)).toBe(true);
    expect(isEventPast('2026-12-12T12:00:00.000Z', fixedNow)).toBe(true);
    expect(isEventPast('2026-12-12T12:00:01.000Z', fixedNow)).toBe(false);
    expect(formatDateTime('invalid')).toBe('Invalid date');
  });

  it('computes green (>50%), amber (20-50%), and red (<20%) seat availability levels', () => {
    expect(getSeatAvailabilityState(60, 100)).toEqual({ percentage: 60, level: 'high' });
    expect(getSeatAvailabilityState(50, 100)).toEqual({ percentage: 50, level: 'medium' });
    expect(getSeatAvailabilityState(20, 100)).toEqual({ percentage: 20, level: 'medium' });
    expect(getSeatAvailabilityState(19, 100)).toEqual({ percentage: 19, level: 'low' });
    expect(getSeatAvailabilityState(0, 100)).toEqual({ percentage: 0, level: 'low' });
  });
});
