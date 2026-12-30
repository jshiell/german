import {
	CURRENT_SCHEMA_VERSION,
	type ProgressExport,
	ProgressExportSchema
} from '#lib/progress/schema.ts';

export type ParseResult = { ok: true; data: ProgressExport } | { ok: false; error: string };

/** Entry `n` upgrades an export of version `n` to version `n + 1`. */
export type Migrations = Record<number, (data: unknown) => unknown>;

/** The steps the app imports with: add one here when `CURRENT_SCHEMA_VERSION` goes up. */
export const MIGRATIONS: Migrations = {
	// Version 2 added the daily limits. These are what the app did before it, not today's defaults.
	1: (data) => {
		const { settings, ...rest } = data as { settings?: object };
		return { ...rest, settings: { ...settings, newPerDay: { cards: 10, points: 5 } } };
	},
	// Version 3 added the verb forms direction, so older records need no change.
	2: (data) => data
};

function migrate(json: unknown, migrations: Migrations): unknown {
	if (typeof json !== 'object' || json === null) return json;
	let data = json as Record<string, unknown>;
	while (
		typeof data.schemaVersion === 'number' &&
		Number.isInteger(data.schemaVersion) &&
		data.schemaVersion < CURRENT_SCHEMA_VERSION
	) {
		const version = data.schemaVersion;
		const step = migrations[version];
		if (!step) return data;
		data = { ...(step(data) as Record<string, unknown>), schemaVersion: version + 1 };
	}
	return data;
}

const NEWER =
	'The file was made by a newer version of the app. Close every window of this app, open it again and import the file again.';

function isNewer(json: unknown): boolean {
	if (typeof json !== 'object' || json === null) return false;
	const { schemaVersion } = json as { schemaVersion?: unknown };
	return Number.isInteger(schemaVersion) && (schemaVersion as number) > CURRENT_SCHEMA_VERSION;
}

/** Migrates and checks an export already parsed from its JSON. */
export function readExport(json: unknown, migrations: Migrations = MIGRATIONS): ParseResult {
	if (isNewer(json)) return { ok: false, error: NEWER };
	const parsed = ProgressExportSchema.safeParse(migrate(json, migrations));
	if (!parsed.success) {
		const [issue] = parsed.error.issues;
		return { ok: false, error: `${issue?.path.join('.') || 'file'}: ${issue?.message}` };
	}
	return { ok: true, data: parsed.data };
}

export function parseExport(text: string, migrations: Migrations = MIGRATIONS): ParseResult {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return { ok: false, error: 'The file is not valid JSON.' };
	}

	return readExport(json, migrations);
}
