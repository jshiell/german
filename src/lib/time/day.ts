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

function runtimeTimeZone(): string {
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

// The local calendar date (YYYY-MM-DD) of an instant in a time zone.
export function dayKey(at: number, timeZone: string = runtimeTimeZone()): string {
	const parts = formatterFor(timeZone).formatToParts(at);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((candidate) => candidate.type === type)?.value ?? '';
	return `${part('year')}-${part('month')}-${part('day')}`;
}
