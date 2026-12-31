# Plan 103: German inside English text is marked German

## Problem

Todo item 55: the page is `lang="en"`, and German inside grammar explanations, definition lines,
the grammar gender note and the deck page's Suspended list has no `lang="de"`, so a screen reader
reads it with the English voice.

- **Gender note.** `genderNote` returns one string, "Bus is masculine (der Bus)"
  (`src/lib/grammar/gender-note.ts:14`–`:19`), drawn as plain text
  (`src/lib/grammar/GapExercise.svelte:91`–`:93`).
- **Suspended list.** `card.front` is plain text, German or English by direction
  (`src/routes/flashcards/[deck]/+page.svelte:83`). The weak spots list already marks it
  with `lang={card.direction === 'en-de' ? undefined : 'de'}`
  (`src/routes/weak-spots/+page.svelte:96`).
- **Definition lines.** `definitionLines` returns strings such as "der Baum (plural): tree" and
  "gehe (gehen, ich form): go" (`src/lib/glossary/dictionary.ts:64`–`:82`), drawn by
  `GermanText.svelte` (`:61`–`:65`) and, for a glossary match, by
  `src/routes/search/+page.svelte:88`. A glossary `base` mixes German with English notes ("an +
  dem; also before forms such as schnellsten"). `.definition span { display: block }`
  (`src/app.css:413`) would put any span inside a line on its own line.
- **Explanations.** 88 points, 175 paragraphs, about 30,600 characters of English with German
  words and examples mixed in, and nothing marks which is which (counted with a script; none
  contains "*"). They are drawn by `src/lib/grammar/Explanation.svelte`, searched by
  `src/lib/search/search.ts:154`, and length-checked by `src/lib/content/lint.ts:84`–`:92`.

## Decisions

1. **How is German in an explanation recorded?** By hand in the content, as `*der Tisch*`.
   Explicit and exact. Rejected: guessing from word lists ("die", "in", "man", "so" and "war" are
   both, in free prose); leaving explanations for a later item (they hold most of the German).
2. **What gets marked?** German words, phrases, example sentences, forms and endings ("*-en*"),
   and "*Konjunktiv*", "*Partizip II*", as plan 102 treats them. A run of German takes one pair of
   stars, its punctuation inside. Arrows, slashes and "+" between German words stay inside the run
   ("*ich → mich*", "*er/sie/es*"). In a hyphenated mix only the German part is marked
   ("*ein*-words").
3. **How is a missed mark found?** A content rule rejects, outside the stars, a word with ä, ö, ü
   or ß or one of: der, das, den, dem, ein, eine, einen, einem, ich, du, er, wir, ihr, nicht, kein,
   ist, und, wenn, mit, sie, haben, sich, zu, von, auf, aus, dass, weil, ob, wer, wie, wo, wann,
   würde, werden, Konjunktiv, Partizip, Perfekt. "die" and "war" are English too, and "sein" is in
   a base lint fixture written as plain text (`src/lib/content/lint.test.ts:19`). Matching ignores
   case, takes whole words by the `\p{L}` pattern of `src/lib/glossary/cue.ts`, and treats each
   part of a hyphenated word on its own. It cannot catch every German word (forms, endings), so
   each marking cycle also reads a script's list of the words inside and outside the stars, and the
   user reads the result (manual check).
4. **How is a definition line split?** The article and the clicked word are German, and so is a
   `base` of one word. In a longer `base`, each word, the first included, is English if it is in a
   list of the English note words, else German. Words are compared as written. "an" is English only
   before "ending" or "adjective". "in" is not on the list, so "das Haus; in zu Hause and nach
   Hause" (`content/a1/glossary.json`) reads its "in" as German, the one known miss. " (plural)"
   and the meaning are English. Not taken: marking only the article, clicked word and one-word
   bases (no list, but German in longer notes stays unmarked).
5. **What if a new glossary note uses an unlisted English word?** It is read as German. No lint:
   the German words in notes are about 150 lemmas, too many to list a second time. The list is
   checked against the data once, in cycle 3.
6. **German inside a meaning or gloss?** Left as it is ("to be interested (in: für)"). Meanings
   are marked, searched and shown as card answers, so markup there reaches much further than this
   item. Added to `docs/todo.md`.
7. **Other German outside the four places** (titles of decks and grammar points)? Out of scope:
   the item names four.
8. **Descriptions.** The explanation also describes the Start button
   (`src/lib/grammar/PointIntro.svelte:23`) and `card.front` the Unsuspend button. A description is
   flat text, so it likely keeps one voice there (unverified). Accepted, as in plan 102.

## Cycles (one commit each, suite green at every commit)

Shared by cycles 1, 3 and 4: a run is `{ text, lang?: 'de' }` (`src/lib/glossary/runs.ts`), and
`src/lib/glossary/Runs.svelte` draws runs, wrapping German ones in `<span lang="de">` without
adding whitespace.

Shared by cycles 5–8, before each commit, with throwaway scripts in the scratchpad: every changed
explanation with "*" removed is identical to the one at `HEAD`; and the distinct words outside and
inside the stars are printed and both lists read.

1. **Gender note.** Failing unit test in `gender-note.test.ts`: `genderNoteRuns` marks the word
   and "der Bus". Failing e2e test in `e2e/lang.spec.ts`: after a wrong answer the note's
   `[lang="de"]` are "Hunger" and "der Hunger". Change: `genderNoteRuns`, with `genderNote` as its
   joined text; `runs.ts`, `Runs.svelte`; `GapExercise.svelte`.
2. **Suspended list.** Failing e2e test in `e2e/lang.spec.ts`: a suspended German-front card has
   `lang="de"` on its front and not on "(verb forms)"; an English-front card has none. Change:
   the deck page.
3. **Definition lines.** Failing unit tests in `dictionary.test.ts` for `definitionRuns`: the word,
   article and one-word base are German, the meaning and " (plural)" are not; "sein, ich form"
   marks "sein" and "ich"; "bekannt, with an ending" leaves "with an ending"; "an + dem" marks
   both; "definite article; also a pronoun" and "+ acc. or dat." mark nothing; "er and es, to him
   form" marks "er" and "es"; "sein (his), form with an ending" marks "sein"; "also das Los; also
   part of verbs such as losfahren" marks "das Los" and "losfahren"; two definitions that give the
   same line give it once. Failing e2e test: the line under a clicked word has its `[lang="de"]`,
   and is still one line. Change: `definitionRuns`, which removes repeats by joined text, and
   `definitionLines`, which only joins its result; `GermanText.svelte` (its `{#each}` keyed by
   joined text), the search page; `.definition span` becomes `.definition > span`. English note
   words to start from: a, acc, accusative, adjective, also, an (as above), and, article, as, at,
   before, command, comparative, dat, dative, definite, end, ending, form, forms, from, genitive,
   him, his, indefinite, inside, joined, me, noun, not, object, of, old, or, other, part,
   participle, past, plural, present, pronoun, reported, separated, short, simple, singular,
   speech, subject, such, superlative, the, them, they, to, us, used, verb, verbs, we, weak, whom,
   with, would, you. Before the commit, print the distinct words of longer bases left as German,
   read them, and add any English ones.
4. **Explanations draw the marks.** Failing unit tests: `explanation.ts` splits "a *b* c" into
   runs and leaves an unpaired "*" as text; `search.test.ts`: "takes den" matches "takes *den*";
   `lint.test.ts`: the paragraph limit does not count stars, and an error is given for a paragraph
   with an unpaired "*" (a pair may not span a blank line), for "**" and for a space just inside a
   star. Failing e2e test: the `e2e-haben` explanation has its `[lang="de"]` and no "*" on the
   point page. Change: `explanation.ts`, `Explanation.svelte`, `search.ts`, `lint.ts`; mark the
   two fixtures with German in them (`e2e-haben`, `e2e-sein`). No content has stars yet, so
   nothing else changes.
5. **Mark A1.** Failing test in `seed.test.ts`: `it.each(['A1'])`, no explanation of the level has
   unmarked German (decision 3). Change: an `unmarkedGerman` function in `explanation.ts`, with
   unit tests including "Ich", "für" and "ein-words"; the 18 files of `content/a1/grammar/`.
6. **Mark A2.** Add "A2" to the list (red); mark the 24 files.
7. **Mark B1.** Add "B1"; mark the 24 files.
8. **Mark B2.** Add "B2"; mark the 22 files.
9. **Enforce.** Failing test in `lint.test.ts`: a point with "der Tisch" unmarked gives an error.
   Change: the rule in `lint.ts`; remove the `it.each` of cycles 5–8, which the lint over the real
   content now covers. Same commit: `docs/agents/content.md` (the mark, decision 2's conventions
   and decision 5's limit) and `docs/agents/ui.md`; in `docs/todo.md` remove item 55 and add
   decision 6's; add to `docs/manual-checks.md`:
   **German marked (plan 103).** Check: German is marked, and read with a German voice. Steps: read
   the marked explanations; with a phone screen reader, listen to an explanation, a clicked word's
   definition, a gender note and the Suspended list. Expected: no German left unmarked and no
   English marked; each is read in its own language (the Start and Unsuspend button descriptions
   are flat text and do not count, decision 8). Verified: not yet.

## Tests touched by user-visible text

No visible text changes; only language marking. These read text that gains spans, and should pass
unchanged as long as `Runs.svelte` adds no whitespace:

- Explanations: `e2e/grammar.spec.ts:149`–`:167` (paragraphs as text); `:113`, `:141`, `:189`
  (`getByText` of the `e2e-sein` sentence); `:131`, `:133` (the same for `e2e-haben`); `:669` (the
  Start button's description). That `getByText` still finds a paragraph with spans inside is
  unverified until cycle 4 runs it.
- Definition lines: `e2e/grammar.spec.ts:424`, `:429`; `e2e/flashcards.spec.ts:742`–`:811`;
  `e2e/layout.spec.ts:1042`; `e2e/a11y.spec.ts:274`, `:279`; `e2e/search.spec.ts:87`;
  `src/lib/glossary/dictionary.test.ts:81`–`:110` (keeps `definitionLines`).
- Gender note: `e2e/grammar.spec.ts:237`, `:251`; `gender-note.test.ts`.

## Deviations
