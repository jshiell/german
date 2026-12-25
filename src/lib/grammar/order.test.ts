import { describe, expect, it } from 'vitest';
import { canBuild, normaliseOrder } from '#lib/grammar/order.ts';

describe('normaliseOrder', () => {
	it.each([
		['case', 'Ich Lese', 'ich lese'],
		[
			'punctuation',
			'Nein: ich lese, sie liest; gut! Wirklich?.',
			'nein ich lese sie liest gut wirklich'
		],
		['extra spaces', '  ich   lese ', 'ich lese'],
		['NFD', 'fu\u0308nf', 'f\u00fcnf']
	])('ignores %s', (_name, text, normalised) => {
		expect(normaliseOrder(text)).toBe(normalised);
	});
});

describe('canBuild', () => {
	it.each([
		['each tile once', 'Heute lese ich.', ['ich', 'heute', 'lese'], true],
		['a grouped tile', 'Ich lese ein Buch.', ['ein Buch', 'ich', 'lese'], true],
		['a grouped tile split apart', 'Ein gutes Buch.', ['ein Buch', 'gutes'], false],
		[
			'a repeated tile',
			'Ich lese und ich schlafe.',
			['ich', 'und', 'lese', 'ich', 'schlafe'],
			true
		],
		['a repeated word with one tile', 'Ich lese und ich.', ['ich', 'und', 'lese'], false],
		['a spare tile', 'Ich lese.', ['ich', 'lese', 'heute'], false],
		['a missing tile', 'Ich lese heute.', ['ich', 'lese'], false],
		['a tile that only fits after another fails', 'a b c', ['a b', 'a', 'b c'], false],
		['a longer tile tried after a shorter one', 'a b c', ['a', 'a b', 'c'], false],
		['a choice that has to be undone', 'a b c', ['a', 'a b c'], false],
		['backtracking', 'a b a c', ['a', 'a c', 'b'], true]
	])('%s', (_name, sentence, tiles, expected) => {
		expect(canBuild(sentence, tiles)).toBe(expected);
	});
});
