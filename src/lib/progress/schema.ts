import { z } from 'zod';

const DirectionSchema = z.enum(['de-en', 'en-de']);

export type Direction = z.infer<typeof DirectionSchema>;

export function recordKey(parts: {
	kind: 'card' | 'point';
	itemId: string;
	direction?: Direction;
}): string {
	return parts.kind === 'card'
		? `card:${parts.itemId}:${parts.direction}`
		: `point:${parts.itemId}`;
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

export interface ReviewLogEntry {
	key: string;
	at: number;
	grade: 'again' | 'hard' | 'good' | 'easy';
}
