import content from 'virtual:content';
import { expect, it } from 'vitest';

it('serves the seed content through the virtual module', () => {
	expect(content.grammar.map((point) => point.id)).toContain('sein-present');
	expect(content.decks.map((deck) => deck.topic)).toContain('food');
});
