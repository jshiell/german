export const LEVELS = ['A1', 'A2', 'B1', 'B2'] as const;

export type Level = (typeof LEVELS)[number];

export function isLevel(value: string): value is Level {
	return (LEVELS as readonly string[]).includes(value);
}
