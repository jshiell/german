import type { Content, GlossaryEntry, Word } from '#lib/content/schema.ts';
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

function headword(word: string, { base, article, plural }: Definition): string {
	if (article && base) return `${article} ${base}${plural ? ' (plural)' : ''}`;
	if (!base) return word;
	return lower(base) === lower(word) ? base : `${word} (${base})`;
}

/** A bracketed note naming a case, as in "through (+ accusative)". */
const CASE_NOTE =
	/\s*\([^()]*(?:accusative|dative|genitive|nominative|\b(?:acc|dat|gen|nom)\.)[^()]*\)/g;

/** What a click shows. Until the answer is out, nothing that could give it away. */
export function definitionLines(word: string, found: Definition[], answered: boolean): string[] {
	const lines = found.map((definition) =>
		answered
			? `${headword(word, definition)}: ${definition.meaning}`
			: `${word}: ${definition.meaning.replace(CASE_NOTE, '')}`
	);
	return [...new Set(lines)];
}
