import { error } from '@sveltejs/kit';
import content from 'virtual:content';
import { findDeck } from '#lib/flashcards/decks.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = ({ params }) => {
	const deck = findDeck(content, params.deck);
	if (!deck) error(404);
	return { deck };
};
