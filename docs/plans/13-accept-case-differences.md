# Plan 13: Accept case differences with a note

## Problem

Typed marking is case-sensitive, so a learner who types `Danke` for the lemma `danke` (or `bitte`, and other lower-case entries) is marked wrong and the card comes round again. The user wants an answer that differs only in letter case to be accepted with a note, not marked wrong.

What step 1 and the review found:

- `mark` (`src/lib/marking/mark.ts:39-51`) returns `correct` on an exact NFC match, then `accepted-with-note` when `matchWithRules` reads the answer as a variant through the umlaut rules, else `wrong`. `matchWithRules` (`:22-37`) compares character by character with `startsWith`, so case is significant.
- The rules are the `MarkingRule` union (`:1`), `RULE_ORDER` (`:9`) and `REPLACEMENTS` (`:11-19`, with title-case texts for capitals: `Ä` is `Ae`). `rule-text.ts` maps each rule to text with a `Record<MarkingRule, string>`, so a new rule needs a text in the same commit or `svelte-check` fails.
- Both typed callers use `mark`: `markTyped` (`src/lib/flashcards/typed.ts:10-13`, a noun accepts `der Tisch` and `Tisch`) and `markGap` (`src/lib/grammar/gap.ts:9-13`). `markChoice` is separate and stays exact (`mark.ts:59-68`).
- Both pages already render `accepted-with-note` as `Correct, written with <rules>. Expected <variant>` (`src/routes/flashcards/[deck]/study/+page.svelte:164-166`, `src/lib/grammar/GrammarPractice.svelte:167-169`) and grade it Good (`autoGrade`, `gapGrade`). The UI and grading need no change.
- Pinned tests that assert the old behaviour: `mark.test.ts:51` ("a different case", `essen` for `Essen`, wrong), `mark.test.ts:136` ("a lower-case capital umlaut", `aepfel` for `Äpfel`, wrong), `typed.test.ts:33-34` (`tisch`, `der tisch` wrong), `gap.test.ts:36` ("typed is case-sensitive": `Bin` for `bin` wrong). AGENTS.md "Marking and time" says `mark` is "case- and whitespace-sensitive inside the answer" and "Capital `ẞ` is not handled".
- `src/lib/grammar/gap.ts:5` has a comment, "Right (exactly or with an umlaut note) is Good", that becomes stale.
- No e2e test types a case-only difference. The e2e wrong answers (`die` for `der`, `bist` for `bin`) differ by word, so they stay wrong. The fixtures can drive the new specs: the typed flashcard on `bread` accepts `das Brot` or `Brot`, and the first `e2e-sein` item is typed with accepted `['bin']`.
- Content today: no all-capital lemma, `SS` or `ẞ`; every grammar accepted value is a single lower-case verb form; five greetings lemmas are multi-word.
- Unverified assumption: `'ẞ'.toLowerCase() === 'ß'` and `'ß'.toUpperCase() === 'SS'` are standard Unicode mappings, not run here. The cycle 2 tests pin the behaviour.

## Decisions

1. **Any case-only difference is accepted with a note, for every word, nouns included** (user's answer). A noun typed lower-case (`tisch`) is a real spelling error, but the note and the shown `Expected Tisch` still tell the learner, and `mark` stays unaware of word class.
2. **"Case-only" means any letters, not just the first** (`DANKE`, `daNKe`): simplest rule, one comparison, and the note shows the expected form.
3. **New rule id `case`, text `different capitalisation`**, so the line reads `Correct, written with different capitalisation. Expected Danke`. No new result field: `rules` already carries rule ids.
4. **`case` goes last in `RULE_ORDER`**, after the umlaut rules, so `aepfel` for `Äpfel` reads `ae for ä, different capitalisation`.
5. **How the comparison works:** at each position take the slice of the answer with the same length as the variant character, and compare the two lower-cased. A match that is not exact adds `case`. Nothing lower-cases the whole answer first, so a character whose lower-case has a different length cannot shift positions.
6. **Umlaut rules and case combine per occurrence.** The written-out text (`ae`, `ss`) is compared case-insensitively too, and a case difference on it adds `case`. Rules still apply only to the accepted variant, never to the learner's answer.
7. **`ß`, `ẞ` and `SS`:** `STRASSE` for `Straße` gives `['ss-for-ß', 'case']`; `STRAẞE` gives `['case']` (capital `ẞ` lower-cases to `ß`). This replaces AGENTS.md's "Capital `ẞ` is not handled".
8. **Known limit:** a capital umlaut is written out in title case (`Ae`), so `AEPFEL` for a variant `ÄPFEL` also gets `case` although both are all capitals. No content has an all-capital variant, so this is left as is.
9. **First variant that reads as the answer wins, as now,** and that now includes a match through `case`: an earlier variant matched with `case` beats a later one that would match exactly. No content has such a pair (only the noun article pair, which never overlaps).
10. **Dropped umlauts stay wrong** (`Madchen` for `Mädchen`): only case and the four written-out rules are tolerated.
11. **`markChoice` is unchanged**: choice answers are picked from fixed options.
12. **Grammar gaps are included.** A future gap where case carries meaning (`Sie` and `sie`) would accept the wrong pronoun with a note. Plan 10's content rule that a gap is never the first word stays; its reason is now to avoid this, not case-sensitivity.
13. **No change to pages, grading or content.** The `bitte` and `danke` lemmas stay as written.

## Cycles (one commit each, suite green at every commit)

1. **Case-only difference is accepted with a note.** Failing unit tests in `mark.test.ts`: `essen` for `['Essen']`, `danke` for `['Danke']`, `ESSEN`, and `guten morgen` for `['Guten Morgen']` give `accepted-with-note`, rules `['case']`, expected the variant. Guards: `Guten  Morgen` (double space) stays wrong; `Madchen` for `Mädchen` stays wrong. Change: add `'case'` to `MarkingRule` and `RULE_ORDER`, match characters that differ only in case in `matchWithRules` (Decision 5), add `case: 'different capitalisation'` to `rule-text.ts`, and fix the `gap.ts:5` comment. Rows that pin the old behaviour change in the same commit, because the behaviour they describe is what this plan replaces: `mark.test.ts:51` leaves the wrong table; `typed.test.ts:33-34` become `accepted-with-note` and assert `expected` (`Tisch` for `tisch`, `der Tisch` for `der tisch`); add `Der Tisch` (expected `der Tisch`); `gap.test.ts:36` becomes accepted-with-note with expected `bin`; `rule-text.test.ts` gains the `case` row. The `aepfel` row (`mark.test.ts:136`) stays wrong until cycle 2. Files: `mark.ts`, `rule-text.ts`, `gap.ts`, `mark.test.ts`, `rule-text.test.ts`, `typed.test.ts`, `gap.test.ts`.
2. **Case combines with the umlaut and `ß` rules.** Failing tests in `mark.test.ts`: `aepfel` for `Äpfel` gives `['ae-for-ä', 'case']`; `GRUESSE` for `Grüße` gives `['ue-for-ü', 'ss-for-ß', 'case']`; `STRASSE` for `Straße` gives `['ss-for-ß', 'case']`; `STRAẞE` for `Straße` gives `['case']`. Guards: `Gruesse` for `Grüße` stays `['ue-for-ü', 'ss-for-ß']` with no `case`; `Mädchen` for `['Maedchen']` stays wrong. The `aepfel` row (`:136`) leaves the wrong table. Change: compare the written-out replacement text case-insensitively and record `case` when its case differs (Decision 6). Files: `mark.ts`, `mark.test.ts`.
3. **Typed flashcards show the case note (guard, no red).** New e2e in `e2e/flashcards.spec.ts` on the fixture food deck: typed mode on `bread`, answer `brot`, feedback reads `Correct, written with different capitalisation. Expected Brot`. Then finish the session and assert `grade-counts` shows `Good 1` and `Again 0` (a new card graded Again and one graded Good both come back within 20 minutes, so the next card does not tell them apart). Cycles 1 and 2 already cover it, so this is a guard; stash `mark.ts` and rebuild once to see it fail against the pre-plan code. Run 10×. Files: `e2e/flashcards.spec.ts`.
4. **Typed grammar gaps show the case note (guard, no red).** New e2e in `e2e/grammar.spec.ts` on `/grammar/e2e-sein/practice`: answer `Bin` for the gap expecting `bin`, feedback reads `Correct, written with different capitalisation. Expected bin`. Guard as cycle 3, with the same stash check. Run 10×. Files: `e2e/grammar.spec.ts`.
5. **Docs.** AGENTS.md "Marking and time": replace "case- and whitespace-sensitive inside the answer" with the new rule (a case-only difference is `accepted-with-note` with the `case` rule, nouns included, so a lower-case noun is accepted with a note; whitespace inside the answer still counts); change "with the `rules` used" to cover `case`; replace "Capital `ẞ` is not handled" with Decision 7; note Decision 8 and 12 in one line each. Files: `AGENTS.md`.

## Tests touched by user-visible text

- `src/lib/marking/mark.test.ts:51` ("a different case") changes in cycle 1; `:136` ("a lower-case capital umlaut") changes in cycle 2. Row `:123` (`fuer Brueder`) must not change.
- `src/lib/marking/rule-text.test.ts`: new `case` row (cycle 1).
- `src/lib/flashcards/typed.test.ts:33-34` (`tisch`, `der tisch`): change (cycle 1).
- `src/lib/grammar/gap.test.ts:36` ("typed is case-sensitive"): change (cycle 1).
- `e2e/grammar.spec.ts:85,95` (`Wrong. Expected bist`, `Wrong. Expected bin`) and `e2e/flashcards.spec.ts:248` (`Wrong. Expected die`): differ by word, not case, so unchanged; re-run.
- `Correct` assertions throughout e2e use the exact-match path, unchanged.

## Deviations

- `dc10c70` (cycle 3): `reviewed` and `grade-counts` count grade events, not distinct cards, so the plan's "`Good 1` and `Again 0`" over a finished session could not be asserted as written. The test types `brot` (the only Good), unchecks Typed, grades the remaining three showings Easy, and asserts `7 reviewed` and `Again 0, Hard 0, Good 1, Easy 6`. Verified to fail against the pre-plan `mark.ts` and to pass 10×.
- `be9b2b2` (cycle 4): no deviation. The guard failed against the pre-plan `mark.ts` and passed 10×, as cycle 3 did.
