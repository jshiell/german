import { z } from 'zod';
import { readExport } from '#lib/progress/export.ts';
import { CURRENT_SCHEMA_VERSION, type ProgressExport } from '#lib/progress/schema.ts';

/** When each synced setting was last changed; null if nothing readable is stored. */
export interface ChangedAt {
	level: number | null;
	cards: number | null;
	points: number | null;
}

/** What devices exchange: the progress, and when its settings were changed. */
export interface SyncDocument {
	format: 1;
	changedAt: ChangedAt;
	progress: Omit<ProgressExport, 'exportedAt'>;
}

/** By code unit, not by locale, so that every device writes the same order. */
const compare = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0);

const sortKeys = (_key: string, value: unknown) =>
	typeof value === 'object' && value !== null && !Array.isArray(value)
		? Object.fromEntries(Object.entries(value).sort(([a], [b]) => compare(a, b)))
		: value;

/** A value as JSON with the keys of every object sorted. */
export const canonical = (value: unknown): string => JSON.stringify(value, sortKeys);

/** The one text for this progress: equal progress gives equal text. */
export function serialise(document: SyncDocument): string {
	const { records, reviewLog } = document.progress;
	const ordered: SyncDocument = {
		...document,
		progress: {
			...document.progress,
			records: records.toSorted((a, b) => compare(a.key, b.key)),
			reviewLog: reviewLog.toSorted(
				(a, b) => compare(a.key, b.key) || compare(a.at, b.at) || compare(a.grade, b.grade)
			)
		}
	};
	return canonical(ordered);
}

export type ParsedDocument = { ok: true; document: SyncDocument } | { ok: false; error: string };

const NEWER =
	'Another device has a newer version of the app. Close every window of this app and open it again.';
const DAMAGED =
	'The synced progress on the server is damaged. To sync again, stop syncing on every device and start with a new code.';

/** Enough to tell a newer document from a damaged one, before the strict check. */
const VersionSchema = z.object({
	format: z.number(),
	progress: z.object({ schemaVersion: z.number() }).optional()
});

const time = z.number().nullable();

const DocumentSchema = z.strictObject({
	format: z.literal(1),
	changedAt: z.strictObject({ level: time, cards: time, points: time }),
	progress: z.record(z.string(), z.unknown())
});

export function parseDocument(text: string): ParsedDocument {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return { ok: false, error: DAMAGED };
	}

	const versions = VersionSchema.safeParse(json).data;
	if (
		versions &&
		(versions.format > 1 || (versions.progress?.schemaVersion ?? 0) > CURRENT_SCHEMA_VERSION)
	) {
		return { ok: false, error: NEWER };
	}

	const parsed = DocumentSchema.safeParse(json);
	if (!parsed.success) return { ok: false, error: DAMAGED };
	// The export's checks want a date, which the document leaves out so that equal progress has
	// equal text.
	const result = readExport({ ...parsed.data.progress, exportedAt: 'sync' });
	if (!result.ok) return { ok: false, error: DAMAGED };
	const { schemaVersion, settings, records, reviewLog } = result.data;
	const progress = { schemaVersion, settings, records, reviewLog };
	return { ok: true, document: { ...parsed.data, progress } };
}
