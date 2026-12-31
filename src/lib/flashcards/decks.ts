import type { Content, Deck } from '#lib/content/schema.ts';
import type { Level } from '#lib/levels.ts';

/** The route parameter for a deck. Kit encodes and decodes it, so it is kept raw here. */
export function deckSlug(deck: Deck): string {
	return `${deck.level.toLowerCase()}-${deck.topic}`;
}

/** The name shown to the learner; the topic is the file name and part of the URL. */
export function deckTitle(deck: Deck): string {
	return deck.title ?? deck.topic;
}

export function findDeck(content: Content, slug: string): Deck | undefined {
	return content.decks.find((deck) => deckSlug(deck) === slug);
}

export function decksForLevel(content: Content, level: Level): Deck[] {
	return content.decks.filter((deck) => deck.level === level);
}
