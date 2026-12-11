import { describe, expect, it } from 'vitest';
import { exportReminderDue } from '#lib/progress/reminder.ts';

const DAY = 24 * 60 * 60 * 1000;
const now = 100 * DAY;

describe('exportReminderDue', () => {
	it.each([
		['there is no progress', { hasProgress: false, lastExportAt: null }, false],
		['there is progress and no export yet', { hasProgress: true, lastExportAt: null }, true],
		['the last export was 13 days ago', { hasProgress: true, lastExportAt: now - 13 * DAY }, false],
		['the last export was 14 days ago', { hasProgress: true, lastExportAt: now - 14 * DAY }, true],
		['there is no progress but an old export', { hasProgress: false, lastExportAt: 0 }, false]
	])('when %s, due is %s', (_label, state, expected) => {
		expect(exportReminderDue({ now, ...state })).toBe(expected);
	});
});
