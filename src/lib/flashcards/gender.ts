import type { Article } from '#lib/articles.ts';
import type { Deck } from '#lib/content/schema.ts';
import { markChoice, type ChoiceResult } from '#lib/marking/mark.ts';
import { KEY_PREFIX, type ReviewLogEntry } from '#lib/progress/schema.ts';

export interface GenderPrompt {
	wordId: string;
	lemma: string;
	article: Article;
}

/** One prompt per noun. The drill is never scheduled; its first answers are logged. */
export function genderPrompts(deck: Deck): GenderPrompt[] {
	return deck.words.flatMap((word) =>
		word.pos === 'noun' && word.article
			? [{ wordId: word.id, lemma: word.lemma, article: word.article }]
			: []
	);
}

export function checkGender(prompt: GenderPrompt, chosen: string): ChoiceResult {
	return markChoice(chosen, [prompt.article]);
}

export function genderKey(wordId: string): string {
	return `${KEY_PREFIX.gender}${wordId}`;
}

/**
 * The nouns whose latest drill answer was wrong, then the rest, each in the order given. Of two
 * answers at the same time, the later one in the log counts.
 */
export function missedFirst(prompts: GenderPrompt[], log: ReviewLogEntry[]): GenderPrompt[] {
	const latest = new Map<string, ReviewLogEntry>();
	for (const entry of log) {
		const seen = latest.get(entry.key);
		if (!seen || entry.at >= seen.at) latest.set(entry.key, entry);
	}
	const missed = (prompt: GenderPrompt) => latest.get(genderKey(prompt.wordId))?.grade === 'again';
	return [...prompts.filter(missed), ...prompts.filter((prompt) => !missed(prompt))];
}

/** The drill queue after its first noun is answered: a miss comes round again at the end. */
export function afterAnswer<T>(queue: T[], correct: boolean): T[] {
	const [head, ...rest] = queue;
	return head === undefined || correct ? rest : [...rest, head];
}

const PATTERNS: readonly { ending: string; article: Article }[] = [
	...['ung', 'heit', 'keit', 'schaft', 'ion', 'tät'].map((ending) => ({
		ending,
		article: 'die' as const
	})),
	...['chen', 'ment'].map((ending) => ({ ending, article: 'das' as const }))
];

/** The ending that gives this noun its article; nothing for an exception to it. */
export function genderPattern({ lemma, article }: GenderPrompt) {
	return PATTERNS.find((pattern) => pattern.article === article && lemma.endsWith(pattern.ending));
}
