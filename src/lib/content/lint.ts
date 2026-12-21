import { explanationParagraphs } from '#lib/grammar/explanation.ts';
import { GAP_MARKER } from '#lib/content/schema.ts';
import type { Content, ContentError, ContentOrder, GrammarPoint } from '#lib/content/schema.ts';

/**
 * Rules `validate-content` enforces on top of validation. The dev server and the build skip them,
 * so unfinished content still builds. `order` is `undefined` when levels.json was unreadable,
 * which skips the order rule instead of reporting every deck as unlisted.
 */
export function lintContent(content: Content, order: ContentOrder | undefined): ContentError[] {
	return [
		...(order === undefined ? [] : unlistedErrors(content, order)),
		...content.grammar.flatMap(longParagraphErrors),
		...content.grammar.flatMap(lowerCaseGapErrors)
	];
}

const MAX_PARAGRAPH = 300;

function longParagraphErrors(point: GrammarPoint): ContentError[] {
	return explanationParagraphs(point.explanation)
		.filter((text) => text.length > MAX_PARAGRAPH)
		.map((text) => ({
			file: grammarFile(point),
			path: 'explanation',
			message: `an explanation paragraph is ${text.length} characters; the limit is ${MAX_PARAGRAPH}`
		}));
}

function lowerCaseGapErrors(point: GrammarPoint): ContentError[] {
	return point.items.flatMap((item, i) => {
		const options = [...item.accepted, ...(item.type === 'choice' ? item.distractors : [])];
		const startsSentence = item.sentence.startsWith(GAP_MARKER);
		return startsSentence && options.some((option) => !/^\p{Lu}/u.test(option))
			? [
					{
						file: grammarFile(point),
						path: `items.${i}`,
						message: 'the gap starts the sentence, so every answer option starts with a capital'
					}
				]
			: [];
	});
}

function grammarFile(point: GrammarPoint): string {
	return `${point.level.toLowerCase()}/grammar/${point.id}.json`;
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
				grammarFile(point),
				point.level,
				'points',
				'point',
				point.id,
				order[point.level]?.points
			)
		)
	];
}
