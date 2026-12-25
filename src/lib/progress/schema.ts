import { z } from 'zod';
import { LEVELS } from '#lib/levels.ts';
import { LimitSchema } from '#lib/scheduling/limits.ts';

const DirectionSchema = z.enum(['de-en', 'en-de', 'forms']);

export type Direction = z.infer<typeof DirectionSchema>;

/**
 * The start of every record key and review-log key of each kind. A `gender:` key is a gender
 * drill answer, which is logged but has no record.
 */
export const KEY_PREFIX = { card: 'card:', point: 'point:', gender: 'gender:' } as const;

export function recordKey(parts: {
	kind: 'card' | 'point';
	itemId: string;
	direction?: Direction;
}): string {
	return parts.kind === 'card'
		? `${KEY_PREFIX.card}${parts.itemId}:${parts.direction}`
		: `${KEY_PREFIX.point}${parts.itemId}`;
}

export const ProgressRecordSchema = z
	.strictObject({
		key: z.string().min(1),
		kind: z.enum(['card', 'point']),
		itemId: z.string().min(1),
		direction: DirectionSchema.optional(),
		suspended: z.boolean(),
		schedule: z.record(z.string(), z.json()),
		updatedAt: z.number()
	})
	.superRefine((record, ctx) => {
		if (record.kind === 'card' && record.direction === undefined) {
			ctx.addIssue({ code: 'custom', path: ['direction'], message: 'a card needs a direction' });
		}
		if (record.kind === 'point' && record.direction !== undefined) {
			ctx.addIssue({ code: 'custom', path: ['direction'], message: 'a point has no direction' });
		}
		if (record.key !== recordKey(record)) {
			ctx.addIssue({ code: 'custom', path: ['key'], message: 'key does not match the fields' });
		}
	});

export type ProgressRecord = z.infer<typeof ProgressRecordSchema>;

/** Far past any real review, and far inside what date formatting accepts. */
const LATEST_REVIEW_AT = Date.UTC(9999, 0, 1);

export const ReviewLogEntrySchema = z.strictObject({
	key: z.string().min(1),
	at: z.number().min(0).max(LATEST_REVIEW_AT),
	grade: z.enum(['again', 'hard', 'good', 'easy'])
});

export type ReviewLogEntry = z.infer<typeof ReviewLogEntrySchema>;

export const CURRENT_SCHEMA_VERSION = 3;

export const ProgressExportSchema = z
	.strictObject({
		schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
		exportedAt: z.string().min(1),
		settings: z.strictObject({
			level: z.enum(LEVELS).nullable(),
			newPerDay: z.strictObject({ cards: LimitSchema, points: LimitSchema })
		}),
		records: z.array(ProgressRecordSchema),
		reviewLog: z.array(ReviewLogEntrySchema)
	})
	.superRefine((data, ctx) => {
		const seen = new Set<string>();
		data.records.forEach((record, index) => {
			if (seen.has(record.key)) {
				ctx.addIssue({
					code: 'custom',
					path: ['records', index, 'key'],
					message: `duplicate record key ${record.key}`
				});
			}
			seen.add(record.key);
		});
	});

export type ProgressExport = z.infer<typeof ProgressExportSchema>;
