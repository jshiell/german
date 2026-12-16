import type { Deck, Word } from '#lib/content/schema.ts';
import { recordKey, type Direction } from '#lib/progress/schema.ts';

export interface FlashCard {
	key: string;
	direction: Direction;
	front: string;
	back: string;
	word: Word;
}

const DIRECTIONS: Direction[] = ['de-en', 'en-de'];

function german(word: Word): string {
	return word.article ? `${word.article} ${word.lemma}` : word.lemma;
}

function card(word: Word, direction: Direction): FlashCard {
	const [front, back] =
		direction === 'de-en' ? [german(word), word.gloss] : [word.gloss, german(word)];
	return {
		key: recordKey({ kind: 'card', itemId: word.id, direction }),
		direction,
		front,
		back,
		word
	};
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

/** All de-en cards in deck order, then all en-de cards, so a sibling never gives the answer away. */
export function cardsForDeck(deck: Deck): FlashCard[] {
	return DIRECTIONS.flatMap((direction) => deck.words.map((word) => card(word, direction)));
}
