import { afterEach, describe, expect, it, vi } from 'vitest';
import { fixedClock, systemClock } from '#lib/time/clock.ts';

describe('clock', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('fixedClock always returns the given time', () => {
		const clock = fixedClock(1_700_000_000_000);
		expect(clock.now()).toBe(1_700_000_000_000);
		expect(clock.now()).toBe(1_700_000_000_000);
	});

	it('systemClock reads the current time on every call', () => {
		vi.useFakeTimers();
		vi.setSystemTime(1_000);
		expect(systemClock.now()).toBe(1_000);
		vi.setSystemTime(5_000);
		expect(systemClock.now()).toBe(5_000);
	});
});
