import type { Deck, VerbForms, Word } from '#lib/content/schema.ts';
import { recordKey, type Direction } from '#lib/progress/schema.ts';

export interface FlashCard {
	key: string;
	direction: Direction;
	front: string;
	back: string;
	word: Word;
}

const MEANING_DIRECTIONS = ['de-en', 'en-de'] as const;

/** The word with its article, if it has one. */
export function german(word: Word): string {
	return word.article ? `${word.article} ${word.lemma}` : word.lemma;
}

/** The first spelling of each form: present, past and perfect. */
export function joinedForms({ present, past, perfect }: VerbForms): string {
	return [present, past, perfect].map(([first]) => first).join(' · ');
}

/** The word as read aloud: the gap in a two-part word is a pause. */
export function spokenWord(word: Word): string {
	return german(word).replace(/\s*(\.\.\.|…)\s*/g, ', ');
}

function card(word: Word, direction: Direction, front: string, back: string): FlashCard {
	return {
		key: recordKey({ kind: 'card', itemId: word.id, direction }),
		direction,
		front,
		back,
		word
	};
}

function meaningCard(word: Word, direction: (typeof MEANING_DIRECTIONS)[number]): FlashCard {
	const [front, back] =
		direction === 'de-en' ? [german(word), word.gloss] : [word.gloss, german(word)];
	return card(word, direction, front, back);
}

function formsCards(word: Word): FlashCard[] {
	if (!word.forms) return [];
	return [card(word, 'forms', word.lemma, joinedForms(word.forms))];
}

export interface CardDetails {
	example: Word['example'];
	pluralForm?: string;
}

/** What the learner sees once the answer is out: the example, and a noun's plural with its article. */
export function cardDetails(word: Word): CardDetails {
	if (word.pos !== 'noun' || word.plural === undefined) return { example: word.example };
	return { example: word.example, pluralForm: `die ${word.plural}` };
}

/**
 * All de-en cards in deck order, then all en-de cards, so a sibling never gives the answer away.
 * The verb forms cards come last, after the meanings they build on.
 */
export function cardsForDeck(deck: Deck): FlashCard[] {
	const meanings = MEANING_DIRECTIONS.flatMap((direction) =>
		deck.words.map((word) => meaningCard(word, direction))
	);
	return [...meanings, ...deck.words.flatMap(formsCards)];
}
