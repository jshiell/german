import type { Content, GlossaryEntry, Word } from '#lib/content/schema.ts';
import { WORD } from '#lib/glossary/cue.ts';
import { joinRuns, type Run } from '#lib/glossary/runs.ts';
import { splitWords } from '#lib/glossary/words.ts';

export interface Definition {
	base?: string;
	article?: string;
	meaning: string;
	plural?: true;
}

export interface Dictionary {
	lookup(word: string): Definition[];
}

const isSingleWord = (text: string) => splitWords(text).filter((s) => s.word).length === 1;

const lower = (text: string) => text.toLocaleLowerCase('de');

function definition(word: Word): Definition {
	return {
		base: word.lemma,
		...(word.article ? { article: word.article } : {}),
		meaning: word.gloss
	};
}

/** The forms a word list spells out for one word; the lemma wins over an identical plural. */
function formsOf(word: Word): [form: string, Definition][] {
	const lemma = word.lemma.replace(/^sich /, '').normalize('NFC');
	const plural = word.plural?.normalize('NFC');
	const forms: [string, Definition][] = [[lemma, definition(word)]];
	if (plural && plural !== lemma) forms.push([plural, { ...definition(word), plural: true }]);
	return forms.filter(([form]) => isSingleWord(form));
}

function entryDefinition({ base, article, meaning }: GlossaryEntry): Definition {
	return { ...(base ? { base } : {}), ...(article ? { article } : {}), meaning };
}

export function createDictionary(content: Content): Dictionary {
	const byLower = new Map<string, { form: string; definition: Definition }[]>();
	for (const word of content.decks.flatMap((deck) => deck.words)) {
		for (const [form, found] of formsOf(word)) {
			const key = lower(form);
			byLower.set(key, [...(byLower.get(key) ?? []), { form, definition: found }]);
		}
	}

	const glossary = new Map(content.glossary?.map((entry) => [entry.form, entryDefinition(entry)]));

	return {
		lookup(word) {
			const text = word.normalize('NFC');
			const entry = glossary.get(lower(text));
			if (entry) return [entry];
			const capitalised = text !== lower(text);
			return (byLower.get(lower(text)) ?? [])
				.filter(({ form }) => capitalised || form === text)
				.map((match) => match.definition);
		}
	};
}

/** The English words of glossary notes, as written; any other word of a note is German. */
const NOTE_ENGLISH = new Set(
	`a acc accusative adjective also and article as at before command comparative dat dative definite
	end ending form forms from genitive him his indefinite inside joined me noun not object of old or
	other part participle past plural present pronoun reported separated short simple singular speech
	subject such superlative the them they to us used verb verbs we weak whom with would you`.split(
		/\s+/
	)
);

/** "an" is the German preposition except in "an ending" and "an adjective". */
const isEnglishNote = (word: string, next: string | undefined) =>
	word === 'an' ? next === 'ending' || next === 'adjective' : NOTE_ENGLISH.has(word);

const german = (text: string): Run => ({ text, lang: 'de' });

/**
 * A `base` is German, but a longer one may be a note with English in it, as in "bekannt, with an
 * ending". German words with only spaces between them make one run.
 */
function baseRuns(base: string): Run[] {
	if (!/\s/.test(base)) return [german(base)];
	const words = [...base.matchAll(WORD)];
	const spans: [number, number][] = [];
	words.forEach((match, i) => {
		if (isEnglishNote(match[0], words[i + 1]?.[0])) return;
		const to = match.index + match[0].length;
		const last = spans.at(-1);
		if (last && /^\s+$/.test(base.slice(last[1], match.index))) last[1] = to;
		else spans.push([match.index, to]);
	});
	let end = 0;
	const runs: Run[] = [];
	for (const [from, to] of spans) {
		runs.push({ text: base.slice(end, from) }, german(base.slice(from, to)));
		end = to;
	}
	runs.push({ text: base.slice(end) });
	return runs.filter((run) => run.text !== '');
}

function headword(word: string, { base, article, plural }: Definition): Run[] {
	if (article && base) {
		const named = /\s/.test(base)
			? [german(article), { text: ' ' }, ...baseRuns(base)]
			: [german(`${article} ${base}`)];
		return plural ? [...named, { text: ' (plural)' }] : named;
	}
	if (!base) return [german(word)];
	if (lower(base) === lower(word)) return baseRuns(base);
	return [german(word), { text: ' (' }, ...baseRuns(base), { text: ')' }];
}

/** A bracketed note naming a case, as in "through (+ accusative)". */
const CASE_NOTE =
	/\s*\([^()]*(?:accusative|dative|genitive|nominative|\b(?:acc|dat|gen|nom)\.)[^()]*\)/g;

/** What a click shows. Until the answer is out, nothing that could give it away. */
export function definitionRuns(word: string, found: Definition[], answered: boolean): Run[][] {
	const lines = found.map((definition) =>
		answered
			? [...headword(word, definition), { text: `: ${definition.meaning}` }]
			: [german(word), { text: `: ${definition.meaning.replace(CASE_NOTE, '')}` }]
	);
	return [...new Map(lines.map((line) => [joinRuns(line), line])).values()];
}

export function definitionLines(word: string, found: Definition[], answered: boolean): string[] {
	return definitionRuns(word, found, answered).map(joinRuns);
}
