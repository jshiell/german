import { unlistedHintWords } from '#lib/glossary/cue.ts';
import { createDictionary } from '#lib/glossary/dictionary.ts';
import { splitWords } from '#lib/glossary/words.ts';
import { explanationParagraphs, stripMarks, unmarkedGerman } from '#lib/grammar/explanation.ts';
import { fillGap } from '#lib/grammar/gap.ts';
import { GAP_MARKER } from '#lib/content/schema.ts';
import type {
	Content,
	ContentError,
	ContentOrder,
	Deck,
	GrammarPoint,
	Level
} from '#lib/content/schema.ts';

/**
 * Rules `validate-content` enforces on top of validation. The dev server and the build skip them,
 * so unfinished content still builds. `order` is `undefined` when levels.json was unreadable,
 * which skips the order rule instead of reporting every deck as unlisted.
 */
export function lintContent(
	content: Content,
	order: ContentOrder | undefined,
	glossed: Level[] = []
): ContentError[] {
	return [
		...glossed.flatMap((level) => undefinedWordErrors(content, level)),
		...(order === undefined ? [] : unlistedErrors(content, order)),
		...content.grammar.flatMap(longParagraphErrors),
		...content.grammar.flatMap(unpairedStarErrors),
		...content.grammar.flatMap(unmarkedGermanErrors),
		...content.grammar.flatMap(lowerCaseGapErrors),
		...content.grammar.flatMap(unlistedHintWordErrors)
	];
}

interface Shown {
	file: string;
	path: string;
	text: string;
	gap?: boolean;
}

/** Every German text of a deck that can be clicked, as the app renders it. */
function deckTexts(deck: Deck): Shown[] {
	const file = `${deck.level.toLowerCase()}/words/${deck.topic}.json`;
	return deck.words.flatMap((word, i) =>
		[
			word.article ? `${word.article} ${word.lemma}` : word.lemma,
			word.pos === 'noun' && word.plural ? `die ${word.plural}` : '',
			word.example.de
		].map((text) => ({ file, path: `words.${i}`, text }))
	);
}

function pointTexts(point: GrammarPoint): Shown[] {
	const file = grammarFile(point);
	return point.items.flatMap((item, i) =>
		[
			...(item.type === 'order' ? [] : [item.sentence]),
			...item.accepted.map((accepted) => fillGap(item, accepted))
		].map((text) => ({ file, path: `items.${i}`, text, gap: item.type !== 'order' }))
	);
}

/** Each word of the level with no definition, reported where it first appears. */
function undefinedWordErrors(content: Content, level: Level): ContentError[] {
	const dictionary = createDictionary(content);
	const texts = [
		...content.decks.filter((deck) => deck.level === level).flatMap(deckTexts),
		...content.grammar.filter((point) => point.level === level).flatMap(pointTexts)
	];
	const missing = new Map<string, ContentError>();
	for (const { file, path, text, gap = false } of texts) {
		for (const segment of splitWords(text, { gap })) {
			const key = segment.text.toLocaleLowerCase('de');
			if (!segment.word || missing.has(key) || dictionary.lookup(segment.text).length > 0) continue;
			missing.set(key, { file, path, message: `no definition for "${segment.text}"` });
		}
	}
	return [...missing.values()];
}

const MAX_PARAGRAPH = 300;

function longParagraphErrors(point: GrammarPoint): ContentError[] {
	return explanationParagraphs(point.explanation)
		.map((text) => stripMarks(text).length)
		.filter((length) => length > MAX_PARAGRAPH)
		.map((length) => ({
			file: grammarFile(point),
			path: 'explanation',
			message: `an explanation paragraph is ${length} characters; the limit is ${MAX_PARAGRAPH}`
		}));
}

/** A star left over once the marks are taken out, or two together, would show on the page. */
function unpairedStarErrors(point: GrammarPoint): ContentError[] {
	return explanationParagraphs(point.explanation)
		.filter((text) => text.includes('**') || stripMarks(text).includes('*'))
		.map(() => ({
			file: grammarFile(point),
			path: 'explanation',
			message: 'German is marked in pairs, as *der Tisch*, within one paragraph'
		}));
}

/** A screen reader reads German left unmarked in an English voice. */
function unmarkedGermanErrors(point: GrammarPoint): ContentError[] {
	return [...new Set(unmarkedGerman(point.explanation))].map((word) => ({
		file: grammarFile(point),
		path: 'explanation',
		message: `“${word}” is German and is not marked, as *der Tisch*`
	}));
}

function lowerCaseGapErrors(point: GrammarPoint): ContentError[] {
	return point.items.flatMap((item, i) => {
		if (item.type === 'order') return [];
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

function unlistedHintWordErrors(point: GrammarPoint): ContentError[] {
	return point.items.flatMap((item, i) =>
		item.type === 'order'
			? []
			: unlistedHintWords(item.sentence).map((word) => ({
					file: grammarFile(point),
					path: `items.${i}`,
					message: `hint word "${word}" is in neither list in src/lib/glossary/cue.ts`
				}))
	);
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
