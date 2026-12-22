# Plan 49: Click a German word to see its definition

Branch `49-word-definitions`.

## Problem

"When presenting a word or phrase, the user should be able [to click] on individual words and see the definition of the clicked word."

- German is rendered as plain strings: card front, back and details (`src/routes/flashcards/[deck]/study/+page.svelte:93,96,123,148`), the gender drill lemma (`src/routes/flashcards/[deck]/gender/+page.svelte:24`), the filled and gap sentences (`src/lib/grammar/GrammarPractice.svelte:131,136`).
- The only dictionary is the word lists (`WordSchema`, `src/lib/content/schema.ts`): 1,725 entries with `lemma`, `plural`, `article`, `gloss`. Exact matching covers about 40% of the tokens in example and grammar sentences; `die`, `ist`, `ich`, `hat` and conjugated verbs have no entry.
- A throwaway count found about 1,890 distinct forms with no match, about 214 of them in A1. It ignored case and counted bracketed cues, so cycle 13 recounts.
- 351 of 468 gap sentences contain a bracketed cue, German (`(sein)`, `(Bruder)`) or English (`(the)`, `(not a)`); the data does not mark which.
- All four levels are released, and a released level may hold no unreviewed words or grammar (`validate.ts`).
- The build drops unreviewed content (`reviewed.ts`); the dev server shows it.
- `validate-content` runs over `content` and `e2e/content` (`package.json`).
- `Content` literals in existing tests (for example `decks.test.ts:6`) have no glossary.
- `keyboard.spec.ts:46-47` pins Tab after Next on a choice gap to the first option, and `docs/agents/study.md` documents it.

## Decisions

1. **Own glossary** (user): `content/<level>/glossary.json` holds `{ level, entries: [{ form, base?, article?, meaning, reviewed }] }`.
2. **One entry per form** (user), lower-case and NFC, a single word; its meaning lists every sense, including a noun sense if the form also spells a noun. A form appears in one glossary only, whatever its level. `meaning` holds English only: no German words and no gender, case, number or person labels. Such notes go in `base` (`sein, ich form`) or are left out.
3. **Feature and A1 glossary in this plan** (user). A2–B2 are later content plans, each adding its level to the coverage check.
4. **Where** (user): examples, the plural line, the German side of a revealed card, the gender drill lemma once answered, the gap sentence and the filled sentence. Never before the answer on cards or the gender drill.
5. **Before a gap is answered, the lookup shows the meaning only** (user): the clicked word and its meaning; no article, base form or plural tag.
6. **A line under the text** (user), one per sentence, scoped to that sentence; clicking the same word again closes it. It also closes whenever the text stops being clickable, so it cannot survive into a new question, including when the last card repeats.
7. **Each word is a button** (user), `display: inline` with the global button box styles reset. Inline words are exempt from the 44px rule.
8. **Lookup order:** a glossary entry for the lower-cased word wins. Otherwise the word lists, all levels: entries whose lemma (without `sich`) or plural is that single word in the same case; a capitalised word with no such match falls back to ignoring case; a lower-case word never matches a capitalised lemma or plural. Matches from one entry are merged. Several entries show as separate lines. No match is plain text. Multi-word lemmas are not matched.
9. **Not clickable:** English text, bracketed cues in gap and filled sentences (user), grammar explanations, anything inside a `role="status"` region, choice options, gender buttons, deck titles and the Suspended list. So typed feedback on an English-front card offers only the example and plural line.
10. **Tab after Next on a choice gap reaches the sentence's words first** (user). The spec and the doc line change.
11. **Names are glossary entries** (user), for example "a first name", "a city".
12. **Glossary review is not tied to release:** unreviewed entries are allowed in a released level and dropped from the build, so their words are not clickable in production until you review them.
13. **Coverage is opt-in per level:** `levels.json` gains `glossed: []`; lint requires every clickable word of a glossed level to resolve, reviewed or not. It uses the same splitter and lookup as the app.
14. **`Content.glossary` is optional** and omitted when empty, so no passing test has to change for the type.
15. **The definition line uses `aria-live="polite"`**, not `role="status"`: the specs locate the one status region by role.
16. **Word-list glosses such as "friend (female)" still hint at gender** before a gap is answered. Accepted: it follows from decision 5.
17. **No version bump:** nothing stored changes.

## Cycles (one commit each, suite green at every commit)

1. **Split text into words.** Red: `src/lib/glossary/words.test.ts`: segments of `Die E-Mail ist da.` mark words (`\p{L}+(-\p{L}+)*`) and keep everything else, joining back to the input; with the gap option, a bracketed cue is plain text (`Ich ___ müde. (sein)`, `___ Haus ist neu. (the)`). Files: `src/lib/glossary/words.ts`.
2. **Word-list lookup.** Red: `dictionary.test.ts`: `Brot` and `brot`-at-sentence-start rules of decision 8 (`würde` does not match `Würde`; `Essen` returns noun and verb; `essen` only the verb); `Äpfel` gives `der Apfel` marked plural; `freuen` matches `sich freuen`; a word that is both lemma and plural of one entry appears once; multi-word and unknown give nothing. Files: `src/lib/glossary/dictionary.ts`.
3. **Two forms of a definition.** Red: unit test: the answered form reads `das Brot: bread` and marks a plural; the unanswered form has the clicked word and meaning only, with no article, base or plural tag. Files: `dictionary.ts`.
4. **Glossary files validate.** Red: `validate.test.ts`: a good file lands in `content.glossary`; level/directory mismatch, an upper-case or two-word form, and a form repeated across files fail; an unreviewed entry in a released level passes; no glossary means no `glossary` key. `levelOf`, `unreviewedIn`, `idsIn` and the final branch gain the third file kind. Files: `schema.ts`, `validate.ts`.
5. **Build keeps reviewed entries only.** Red: `reviewed.test.ts`: the reviewed entry survives and the unreviewed one does not. Files: `reviewed.ts`.
6. **Glossary wins over word lists.** Red: `dictionary.test.ts`. Files: `dictionary.ts`.
7. **Clickable example sentence.** Red e2e in `flashcards.spec.ts`: after Reveal, click `Brot` in the example; the definition scoped to the example shows `das Brot: bread`; click again, it is empty. Add `GermanText.svelte` (text, `answered`, gap option, element attributes, optional plain label) and `button.word` styles; the empty definition line takes no space. Files: `src/lib/glossary/GermanText.svelte`, `app.css`, study page, `flashcards.spec.ts`.
8. **Revealed card and plural line.** Red e2e: before Reveal the front has no button; after it the German side and `Plural: die Brote` are clickable in both directions. Reset test: finish all but one card, reveal it, open the front definition, grade Good, and the same front shows no definition. `front`, `back` and `plural` text is unchanged. Files: study page, `GermanText.svelte`, `flashcards.spec.ts`.
9. **Gender drill lemma.** Red e2e: no button before answering, one after, definition gone after Next. Files: gender page, `flashcards.spec.ts`.
10. **Grammar sentences.** Red e2e in `grammar.spec.ts`: add reviewed `e2e/content/a1/glossary.json` (`ich`, `du`, `bin`, `mein`); in `e2e-haben`, `Hunger` shows meaning only before answering and `der Hunger` in the filled sentence after; the cue is not a button. In the same commit, `keyboard.spec.ts` expects Tab after Next to pass the sentence words before the options, and `docs/agents/study.md` says so. The sentence's accessible description is unchanged. Files: `GrammarPractice.svelte`, the fixture, `grammar.spec.ts`, `keyboard.spec.ts`, `docs/agents/study.md`.
11. **Accessibility and layout guard** (guard). Open definitions in `a11y.spec.ts` (both schemes) and no sideways scroll at 320px in `layout.spec.ts`. Files: those specs.
12. **Coverage lint.** Red: `lint.test.ts`: a glossed level with an unmatched word in a lemma, plural, example, gap sentence or accepted answer fails naming file and word; a cue word and an unlisted level pass. `lintContent` takes the glossed list as an optional third argument. Files: `schema.ts`, `validate.ts`, `lint.ts`, `load.ts`.
13. **A1 glossary** (content). Recount. Draft `content/a1/glossary.json` with `reviewed: false` for every unmatched A1 form, names included, and set `glossed: ["A1"]`; cycle 12's lint is the failing check. Before committing, a scratchpad script lists every gap item whose pre-answer lookups contain an accepted answer as a whole word; review each hit by hand. Files: `content/a1/glossary.json`, `content/levels.json`.
14. **Language review of the glossary.** An agent on `model: "opus"` with web search writes `docs/a1-glossary-review.md`; one commit adds it, then one fix commit, recorded in Deviations. Same shape as plan 36.
15. **Docs** (TDD-exempt). `docs/agents/content.md`: the glossary file, its rules, `glossed`, and that unreviewed glossary entries are allowed in a released level. `docs/agents/ui.md`: the component, the 44px exception and where words are not clickable. `AGENTS.md`: add `src/lib/glossary/` to the UI row. Files: those three.

**After the cycles:** you read the A1 glossary in the dev server and send corrections; I flip `reviewed` only on your message, in one commit, before or after the merge as you choose.

## Tests touched by user-visible text

Visible text is unchanged; words become buttons:

- `flashcards.spec.ts`: `toHaveText` on `front`, `back`, `example-de`, `plural`, `lemma` must still pass, so the component adds no whitespace and the definition sits outside those elements. Button lookups by name (`Reveal`, `Easy`, `Next`, `das`, `der`) must not match a German word; use `exact: true` only where one does.
- `grammar.spec.ts`, `home.spec.ts`: option lookups (`bist`, `ist`), scoped to the Options group or `exact`.
- `keyboard.spec.ts:29-57`: the accessible descriptions stay; the Tab steps after Next change (decision 10, cycle 10).

## Deviations

- Cycle 2: decision 8 says a capitalised word falls back to ignoring case only when nothing matches in the same case, but cycle 2 asks for `Essen` to return noun and verb. Built as the cycle says: a capitalised word matches either case, a lower-case word only a lower-case form.
- Cycle 10: the fixture also needs a `Hunger` entry, since no e2e word list has it. No e2e fixture sentence has a bracketed cue, so "the cue is not a button" is covered only by the cycle 1 unit test.
- Cycle 13: 205 entries, not the estimated 214.
- Cycle 14: all the review's suggestions applied: 68 entries changed and 10 added, among them `mit`, `noch`, `zu`, `auf` and `an`, which had word-list matches that did not fit A1.
- Cycle 13 (`3c48456`): the leak check over every gap item found no A1 leak and two elsewhere, from word-list glosses. The B2 one is fixed in `74c313d`; English "will" against the German answer `will` is harmless.
- Cycle 14 (`298f873`): rare noun senses (`die Habe`, `die Esse`, `die Warte` and others) are left out, against decision 2.
- After the audit (`74c313d`, user): before a gap is answered, bracketed notes naming a case are hidden.
- Commits for the notes above: cycle 2 `91ff5ea`, cycle 10 `b393ade`.
