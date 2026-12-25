import type { Content } from '#lib/content/schema.ts';
import type { Level } from '#lib/levels.ts';
import { LEVELS } from '#lib/levels.ts';

export type LevelCounts = {
	words: number;
	wordsReviewed: number;
	forms: number;
	formsReviewed: number;
	points: number;
	items: number;
	itemsReviewed: number;
	released: boolean;
};

export function contentReport(content: Content): Record<Level, LevelCounts> {
	const entries = LEVELS.map((level) => {
		const words = content.decks.filter((d) => d.level === level).flatMap((d) => d.words);
		const forms = words.flatMap((w) => w.forms ?? []);
		const points = content.grammar.filter((p) => p.level === level);
		const items = points.flatMap((p) => p.items);
		const counts: LevelCounts = {
			words: words.length,
			wordsReviewed: words.filter((w) => w.reviewed).length,
			forms: forms.length,
			formsReviewed: forms.filter((f) => f.reviewed).length,
			points: points.length,
			items: items.length,
			itemsReviewed: items.filter((i) => i.reviewed).length,
			released: content.released.includes(level)
		};
		return [level, counts] as const;
	});
	return Object.fromEntries(entries) as Record<Level, LevelCounts>;
}
