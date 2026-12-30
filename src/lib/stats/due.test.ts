import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Content, Deck, GrammarPoint, Word } from '#lib/content/schema.ts';
import { cardsForDeck } from '#lib/flashcards/cards.ts';
import { buildQueue } from '#lib/flashcards/queue.ts';
import { buildPointQueue } from '#lib/grammar/queue.ts';
import { pointsForLevel } from '#lib/grammar/points.ts';
import type { ProgressRecord, ReviewLogEntry } from '#lib/progress/schema.ts';
import { moreLabel, moreToOffer, studyCounts } from '#lib/stats/due.ts';

const now = Date.parse('2026-06-01T12:00:00Z');
const timeZone = 'UTC';
const HOUR = 3_600_000;

const word = (id: string): Word => ({
	id,
	lemma: id,
	pos: 'other',
	gloss: id,
	example: { de: 'x', en: 'x' },
	reviewed: true
});

const deck = (topic: string, wordCount: number, level: Deck['level'] = 'A1'): Deck => ({
	level,
	topic,
	words: Array.from({ length: wordCount }, (_, i) => word(`${topic}${i}`))
});

const point = (id: string, level: GrammarPoint['level'] = 'A1'): GrammarPoint => ({
	id,
	level,
	title: id,
	explanation: 'x',
	reviewed: true,
	items: [
		{
			id: `${id}-1`,
			type: 'typed',
			sentence: 'Ich ___ müde.',
			translation: 'I am tired.',
			accepted: ['bin'],
			reviewed: true
		}
	]
});

const contentOf = (decks: Deck[], grammar: GrammarPoint[] = []): Content => ({
	decks,
	grammar,
	released: []
});

const stored = (dueAt: number) => ({
	cardId: 'x',
	stability: 1,
	difficulty: 1,
	state: 2,
	scheduleStatus: 'review',
	dueAt: new Date(dueAt).toISOString(),
	lastReviewAt: new Date(now - 48 * HOUR).toISOString(),
	reps: 1,
	lapses: 0,
	scheduledDays: 1,
	learningStep: 0
});

const cardRecord = (id: string, dueAt: number): ProgressRecord => ({
	key: `card:${id}:de-en`,
	kind: 'card',
	itemId: id,
	direction: 'de-en',
	suspended: false,
	schedule: stored(dueAt),
	updatedAt: 0
});

const input = (content: Content, records: ProgressRecord[] = [], log: ReviewLogEntry[] = []) => ({
	content,
	level: 'A1' as const,
	records,
	log,
	now,
	timeZone
});

describe('studyCounts', () => {
	it('offers the day’s allowance of new cards and points when nothing is stored', () => {
		const content = contentOf(
			[deck('food', 8)],
			Array.from({ length: 7 }, (_, i) => point(`p${i}`))
		);

		const counts = studyCounts(input(content));

		expect([counts.cards, counts.points]).toEqual([10, 5]);
	});

	it('counts within the limits it is given', () => {
		const content = contentOf([deck('food', 8)], [point('p0')]);

		const counts = studyCounts({ ...input(content), limits: { cards: 0, points: 0 } });

		expect(counts).toEqual({ cards: 0, points: 0, firstDeck: undefined });
	});

	it('adds the extra allowance to the counts once the day’s limit is used', () => {
		const content = contentOf(
			[deck('food', 8)],
			Array.from({ length: 7 }, (_, i) => point(`p${i}`))
		);
		const used = [
			...Array.from({ length: 10 }, (_, i) => ({
				key: `card:o${i}:de-en`,
				at: now - HOUR,
				grade: 'good' as const
			})),
			...Array.from({ length: 5 }, (_, i) => ({
				key: `point:o${i}`,
				at: now - HOUR,
				grade: 'good' as const
			}))
		];

		const without = studyCounts(input(content, [], used));
		const counts = studyCounts({ ...input(content, [], used), extra: { cards: 4, points: 2 } });

		expect([without.cards, without.points]).toEqual([0, 0]);
		expect([counts.cards, counts.points]).toEqual([4, 2]);
		expect(counts.firstDeck?.cards).toBe(4);
	});

	it('counts a card due later today', () => {
		const content = contentOf([deck('food', 1)]);

		const counts = studyCounts(input(content, [cardRecord('food0', now + HOUR)]));

		expect(counts.cards).toBe(2);
	});

	it('counts a due card and leaves a not-yet-due one out', () => {
		const content = contentOf([deck('food', 1)]);
		const records = [cardRecord('food0', now - HOUR)];
		const notDue = [cardRecord('food0', now + 24 * HOUR)];

		// de-en is stored, so only the new en-de card is left when it is not due.
		expect(studyCounts(input(content, records)).cards).toBe(2);
		expect(studyCounts(input(content, notDue)).cards).toBe(1);
	});

	it('takes cards first reviewed today off the new allowance', () => {
		const content = contentOf([deck('food', 8)]);
		const log: ReviewLogEntry[] = [0, 1, 2].map((i) => ({
			key: `card:gone${i}:de-en`,
			at: now - HOUR,
			grade: 'good'
		}));

		expect(studyCounts(input(content, [], log)).cards).toBe(7);
	});

	it('names the first deck with something to study, with its own count', () => {
		const content = contentOf([deck('empty', 0), deck('food', 2), deck('home', 3)]);

		const { firstDeck } = studyCounts(input(content));

		expect(firstDeck?.deck.topic).toBe('food');
		expect(firstDeck?.cards).toBe(4);
	});

	it('counts the first deck on its own, below the level total', () => {
		const content = contentOf([deck('food', 1), deck('home', 1)]);
		const records = [cardRecord('home0', now - HOUR)];

		const counts = studyCounts(input(content, records));

		expect(counts.firstDeck?.deck.topic).toBe('food');
		expect([counts.cards, counts.firstDeck?.cards]).toEqual([4, 2]);
	});

	it('skips a first deck with nothing to study', () => {
		const content = contentOf([deck('food', 1), deck('home', 1)]);
		const records = [
			cardRecord('food0', now + 24 * HOUR),
			{
				...cardRecord('food0', now + 24 * HOUR),
				key: 'card:food0:en-de',
				direction: 'en-de' as const
			},
			cardRecord('home0', now - HOUR)
		];

		const counts = studyCounts(input(content, records));

		expect(counts.firstDeck?.deck.topic).toBe('home');
		expect([counts.cards, counts.firstDeck?.cards]).toEqual([2, 2]);
	});

	it('has no first deck when nothing is due or new', () => {
		const content = contentOf([deck('food', 1)]);
		const records = [
			cardRecord('food0', now + 24 * HOUR),
			{
				...cardRecord('food0', now + 24 * HOUR),
				key: 'card:food0:en-de',
				direction: 'en-de' as const
			}
		];

		const counts = studyCounts(input(content, records));

		expect([counts.cards, counts.firstDeck]).toEqual([0, undefined]);
	});

	it('counts cards as the card queues do', () => {
		const content = contentOf([deck('food', 6), deck('home', 6)]);
		const records = [
			cardRecord('food0', now - HOUR),
			cardRecord('food1', now + 24 * HOUR),
			{ ...cardRecord('food2', now - HOUR), suspended: true },
			cardRecord('home0', now - HOUR)
		];
		const log: ReviewLogEntry[] = [0, 1, 2].map((i) => ({
			key: `card:gone${i}:de-en`,
			at: now - HOUR,
			grade: 'good'
		}));
		const queued = (decks: Deck[]) =>
			buildQueue({
				cards: decks.flatMap(cardsForDeck),
				records,
				log,
				now,
				extra: 2,
				timeZone
			}).length;

		const counts = studyCounts({ ...input(content, records, log), extra: { cards: 2, points: 0 } });

		expect([counts.cards, counts.firstDeck?.cards]).toEqual([
			queued(content.decks),
			queued(content.decks.slice(0, 1))
		]);
		expect([counts.cards, counts.firstDeck?.cards]).toEqual([11, 10]);
	});

	it('counts points as the point queue does', () => {
		const content = contentOf([], [point('sein'), point('haben'), point('perfekt', 'A2')]);
		const records: ProgressRecord[] = [
			{
				key: 'point:sein',
				kind: 'point',
				itemId: 'sein',
				suspended: false,
				schedule: stored(now - HOUR),
				updatedAt: 0
			}
		];

		const expected = buildPointQueue({
			points: pointsForLevel(content, 'A1'),
			records,
			log: [],
			now,
			timeZone
		}).length;

		expect(studyCounts(input(content, records)).points).toBe(expected);
		expect(expected).toBe(2);
	});

	it('reports zero and no deck for a level with no content', () => {
		const counts = studyCounts({ ...input(contentOf([])), level: 'B2' });

		expect(counts).toEqual({ cards: 0, points: 0, firstDeck: undefined });
	});
});

describe('the runtime time zone in studyCounts', () => {
	afterEach(() => vi.restoreAllMocks());

	/** Changes the zone the runtime reports, as travelling would. */
	function runtimeZone() {
		const options = Intl.DateTimeFormat().resolvedOptions();
		const lookups = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions');
		return (timeZone: string) => lookups.mockReturnValue({ ...options, timeZone });
	}

	it('is read again on each call', () => {
		const content = contentOf([deck('food', 8)]);
		const log: ReviewLogEntry[] = ['2026-06-09T23:30:00Z', '2026-06-10T00:30:00Z'].map((at, i) => ({
			key: `card:gone${i}:de-en`,
			at: Date.parse(at),
			grade: 'good'
		}));
		const input = {
			content,
			level: 'A1' as const,
			records: [],
			log,
			now: Date.parse('2026-06-10T12:00:00Z')
		};
		const moveTo = runtimeZone();

		moveTo('UTC');
		expect(studyCounts(input).cards).toBe(9);
		moveTo('America/Los_Angeles');
		expect(studyCounts(input).cards).toBe(10);
	});

	it('counts today’s new items once, however many decks there are', () => {
		const log: ReviewLogEntry[] = Array.from({ length: 10 }, (_, i) => ({
			key: `card:gone${i}:de-en`,
			at: now,
			grade: 'good'
		}));
		const formats = vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts');
		const formatsFor = (deckCount: number) => {
			formats.mockClear();
			const decks = Array.from({ length: deckCount }, (_, i) => deck(`d${i}`, 1));
			studyCounts(input(contentOf(decks), [], log));
			return formats.mock.calls.length;
		};

		// The log and the end of today are each read once, not once per deck.
		const once = formatsFor(1);
		expect(once).toBeGreaterThan(0);
		expect(formatsFor(5)).toBe(once);
	});

	it('is looked up once', () => {
		const content = contentOf([deck('food', 1), deck('home', 1)], [point('sein')]);
		const log: ReviewLogEntry[] = [{ key: 'card:gone:de-en', at: now, grade: 'good' }];
		const lookups = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions');

		studyCounts({ content, level: 'A1', records: [], log, now });

		expect(lookups).toHaveBeenCalledTimes(1);
	});
});

describe('moreToOffer', () => {
	const none = { cards: 0, points: 0 };
	const nothingToStudy = (content: Content, log: ReviewLogEntry[] = []) => ({
		...input(content, [], log),
		limits: none
	});

	it('offers a step of each kind that has something unstarted', () => {
		const content = contentOf([deck('food', 1)], [point('p0')]);

		expect(moreToOffer(nothingToStudy(content))).toEqual({ cards: 10, points: 5 });
	});

	it('offers nothing of a kind with nothing unstarted', () => {
		expect(moreToOffer(nothingToStudy(contentOf([], [point('p0')])))).toEqual({
			cards: 0,
			points: 5
		});
		expect(moreToOffer(nothingToStudy(contentOf([deck('food', 1)])))).toEqual({
			cards: 10,
			points: 0
		});
	});

	it('offers both again once an earlier grant is used', () => {
		const content = contentOf([deck('food', 1)], [point('p0')]);
		const used = [
			...Array.from({ length: 10 }, (_, i) => `card:o${i}:de-en`),
			...Array.from({ length: 5 }, (_, i) => `point:o${i}`)
		].map((key) => ({ key, at: now - HOUR, grade: 'good' as const }));

		const more = moreToOffer({
			...nothingToStudy(content, used),
			extra: { cards: 10, points: 5 }
		});

		expect(more).toEqual({ cards: 10, points: 5 });
	});
});

describe('moreLabel', () => {
	it('names the kinds that would be added', () => {
		expect(moreLabel({ cards: 10, points: 5 })).toBe('Study more (up to 10 cards and 5 points)');
		expect(moreLabel({ cards: 10, points: 0 })).toBe('Study more (up to 10 cards)');
		expect(moreLabel({ cards: 0, points: 5 })).toBe('Study more (up to 5 points)');
	});
});
