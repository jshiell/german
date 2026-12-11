export type Direction = 'de-en' | 'en-de';

export interface ProgressRecord {
	key: string;
	kind: 'card' | 'point';
	itemId: string;
	direction?: Direction;
	suspended: boolean;
	schedule: Record<string, unknown>;
	updatedAt: number;
}

export function recordKey(parts: {
	kind: 'card' | 'point';
	itemId: string;
	direction?: Direction;
}): string {
	return parts.kind === 'card'
		? `card:${parts.itemId}:${parts.direction}`
		: `point:${parts.itemId}`;
}
