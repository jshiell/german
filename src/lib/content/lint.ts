import type { Content, ContentError, ContentOrder } from '#lib/content/schema.ts';

/**
 * Rules `validate-content` enforces on top of validation. The dev server and the build skip them,
 * so unfinished content still builds. `order` is `undefined` when levels.json was unreadable,
 * which skips the order rule instead of reporting every deck as unlisted.
 */
export function lintContent(content: Content, order: ContentOrder | undefined): ContentError[] {
	return order === undefined ? [] : unlistedErrors(content, order);
}

function unlistedErrors(content: Content, order: ContentOrder): ContentError[] {
	const unlisted = (
		file: string,
		level: string,
		key: 'decks' | 'points',
		kind: string,
		name: string,
		listed: string[] | undefined
	): ContentError[] =>
		listed?.includes(name)
			? []
			: [
					{
						file,
						path: `order.${level}.${key}`,
						message: `${kind} "${name}" is not listed in the order`
					}
				];

	return [
		...content.decks.flatMap((deck) =>
			unlisted(
				`${deck.level.toLowerCase()}/words/${deck.topic}.json`,
				deck.level,
				'decks',
				'deck',
				deck.topic,
				order[deck.level]?.decks
			)
		),
		...content.grammar.flatMap((point) =>
			unlisted(
				`${point.level.toLowerCase()}/grammar/${point.id}.json`,
				point.level,
				'points',
				'point',
				point.id,
				order[point.level]?.points
			)
		)
	];
}
