const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
	let formatter = formatters.get(timeZone);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat('en-US', {
			timeZone,
			numberingSystem: 'latn',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		});
		formatters.set(timeZone, formatter);
	}
	return formatter;
}

export function runtimeTimeZone(): string {
	return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

const MS_PER_DAY = 86_400_000;

function utcMidnight(key: string): number {
	return Date.parse(`${key}T00:00:00Z`);
}

// The calendar date after `key`. Pure calendar arithmetic, so no time zone is involved.
export function nextDayKey(key: string): string {
	return new Date(utcMidnight(key) + MS_PER_DAY).toISOString().slice(0, 10);
}

const labelFormatter = new Intl.DateTimeFormat('en-US', {
	timeZone: 'UTC',
	numberingSystem: 'latn',
	weekday: 'short',
	month: 'short',
	day: 'numeric'
});

// The date of `key` as 'Tue 9 Jun'. The order is set here, so no locale or punctuation can change it.
export function dayLabel(key: string): string {
	const parts = labelFormatter.formatToParts(utcMidnight(key));
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((candidate) => candidate.type === type)?.value ?? '';
	return `${part('weekday')} ${part('day')} ${part('month')}`;
}

const timeFormatters = new Map<string, Intl.DateTimeFormat>();

function timeFormatterFor(timeZone: string): Intl.DateTimeFormat {
	let formatter = timeFormatters.get(timeZone);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat('en-US', {
			timeZone,
			numberingSystem: 'latn',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23'
		});
		timeFormatters.set(timeZone, formatter);
	}
	return formatter;
}

// The local day and 24-hour time of an instant, as 'Tue 9 Jun, 14:05'.
export function dayTimeLabel(at: number, timeZone: string = runtimeTimeZone()): string {
	const parts = timeFormatterFor(timeZone).formatToParts(at);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((candidate) => candidate.type === type)?.value ?? '';
	return `${dayLabel(dayKey(at, timeZone))}, ${part('hour')}:${part('minute')}`;
}

// Whole calendar days from `from` to `to`; negative when `to` is earlier.
export function daysBetween(from: string, to: string): number {
	return Math.round((utcMidnight(to) - utcMidnight(from)) / MS_PER_DAY);
}

// The first instant of the next local day after `at`. A local day is never 48 hours long, so
// the answer lies in (at, at + 48h]; the date only moves forward, so a binary search finds it.
export function startOfNextDay(at: number, timeZone: string = runtimeTimeZone()): number {
	const today = dayKey(at, timeZone);
	let sameDay = at;
	let laterDay = at + 2 * MS_PER_DAY;
	while (laterDay - sameDay > 1) {
		const middle = sameDay + Math.floor((laterDay - sameDay) / 2);
		if (dayKey(middle, timeZone) === today) sameDay = middle;
		else laterDay = middle;
	}
	return laterDay;
}

// The local calendar date (YYYY-MM-DD) of an instant in a time zone.
export function dayKey(at: number, timeZone: string = runtimeTimeZone()): string {
	const parts = formatterFor(timeZone).formatToParts(at);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((candidate) => candidate.type === type)?.value ?? '';
	return `${part('year')}-${part('month')}-${part('day')}`;
}
