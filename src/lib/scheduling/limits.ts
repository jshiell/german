import { z } from 'zod';

/** How many new items a day, by kind. */
export const LimitSchema = z.number().int().nonnegative();

export interface Limits {
	cards: number;
	points: number;
}

export const DEFAULT_LIMITS: Limits = { cards: 10, points: 5 };

/** The limits Settings offers. */
export const CARD_LIMITS = [0, 5, 10, 20, 30];
export const POINT_LIMITS = [0, 3, 5, 10];
