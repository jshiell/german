# Plan 31: Name the noun's gender when a determiner gap is answered wrong

After a wrong answer to a grammar gap that turns on a noun's gender, the feedback says which gender the noun is ("Bus is masculine (der Bus)"). Implement on a new branch `31-gender-note-on-wrong-gaps` from main.

## Problem

- The user answered "mit der Bus" for "mit dem Bus" and wants the feedback to make clear that Bus is masculine. Today the feedback says only `Wrong. You wrote der. Expected dem` (`WrongTyped.svelte`; a choice gap says `Wrong. Expected dem`, `GrammarPractice.svelte:169-175`). Nothing tells the learner why.
- The content has no gender data on grammar items: `itemFields` in `src/lib/content/schema.ts:86-94` holds `id`, `sentence`, `translation`, `accepted`, `reviewed`, and the item schemas are strict. The gap is only the determiner (`accepted: ["dem"]`), and the noun sits inside the sentence (`"Ich fahre mit ___ Bus. (the)"`).
- Word decks carry `article` per noun, but a sentence noun is not linked to a deck word (it may be inflected or absent from every deck), so deriving the gender from the decks is unreliable. Rejected.
- Gender-dependent items, found by scanning `content/*/grammar/*.json` for an `accepted` answer that is a determiner (see Decision 7 for the forms): 38 items in 11 points. A1 (24): `accusative` 5, `definite-articles` 5, `indefinite-articles` 5, `negation` 3, `possessives` 5, `prepositions-place` 1. A2 (14): `dative-articles` 7, `prepositions-direction` 5, `time-prepositions` 2. Four of them are exempt (Decision 8), leaving 34 that get `noun` (A1 22, A2 12).
- The feedback sits in an always-present `<div role="status">` (`GrammarPractice.svelte:166-181`), so text added there is announced. Tests pin it with `getByTestId('feedback')` and exact `toHaveText` (`grammar.spec.ts:75,124,134,144,157,179`), the status text (`grammar.spec.ts:256`) and `layout.spec.ts:519`. A separate element leaves these untouched.
- Fixture: `e2e-haben-ich` is the only item of `e2e-haben` (`Ich ___ Hunger.`), and tests answer it repeatedly (`grammar.spec.ts:174-176,230-231,279-280`), so no item may be added. `e2e-sein-du` is a choice item (`Du ___ mein Freund.`).
- Unverified: how a screen reader reads the extra paragraph in the status region; that the build-time reviewed filter passes the new key through (cycle 3's e2e run proves it).

## Decisions

1. **Gender data** (user's answer): an optional item field `noun: { word, gender }`, `gender` one of `masculine`, `feminine`, `neuter`, `plural`. Hand-authored; no lookup in the decks. In the JSON it goes after `accepted` (and `distractors`), before `reviewed`.
2. **When shown** (user's answer): only after a wrong answer, for typed and choice gaps. A correct or accepted-with-note answer shows nothing extra.
3. **Class of items** (user's answer): all determiner gaps (articles, ein-, kein-, possessives, and contractions), 38 items. Exemptions per Decision 8.
4. **Wording and place:** a separate `<p data-testid="gender-note">` inside the `role="status"` div, after the feedback paragraph. Text: `<word> is <gender> (<article> <word>)`, with `are` for `plural`: `Bus is masculine (der Bus)`, `Eltern are plural (die Eltern)`. Articles: masculine `der`, feminine `die`, neuter `das`, plural `die`. The `feedback` paragraph is unchanged, so the exact-text tests hold. Plain paragraph, no new class.
5. **Pure function** `genderNote(item)` in `src/lib/grammar/gender-note.ts` returns the text or `null`; the page shows it only when the outcome is `wrong`.
6. **Schema rule:** `noun.word` must be a whole word of the sentence, matched by splitting on `/\p{L}+/gu` (`\b` fails on umlauts), so `Kind` does not match inside `Kindern`. One shared predicate, applied to both item variants. Strict object. No export or IndexedDB change (content only). Zod object-level refines do not run when a field already failed, so the invalid-gender and unknown-key tests use a word that is in the sentence.
7. **Guard for content:** `seed.test.ts` gets an `it.each(LEVELS)` test. A determiner item is one with an `accepted` answer that, lower-cased, matches `DETERMINERS` (a constant in the test: der, die, das, dem, den, des, ein, eine, einen, einem, einer, eines, kein, keine, keinen, keinem, keiner, mein, meine, meinen, meinem, meiner, dein, deine, deinen, deinem, deiner, sein, seine, seinen, seinem, seiner, ihr, ihre, ihren, ihrem, ihrer, unser, unsere, unseren, unserem, unserer, euer, eure, euren, eurem, eurer, zur, zum, im, am, ins, beim, vom). Lower-casing matters: the definite-articles answers are capitalised (`Der`). The test asserts the matched count per level (A1 24, A2 14, B1 0, B2 0) so a too-narrow list cannot pass, and that every matched item outside the exempt ids has `noun`. Enforced by `npm test` only.
8. **Exempt ids** (user's answer), listed in the guard: `time-prepositions-im` and `time-prepositions-am` (the usual error is the preposition, not gender), `possessives-seine` and `possessives-ihr` (the usual error is the wrong owner). They get no `noun`.
9. **Fixtures:** `e2e-haben-ich` gets `noun: { word: "Hunger", gender: "masculine" }` (typed) and `e2e-sein-du` gets `noun: { word: "Freund", gender: "masculine" }` (choice). Neither is a determiner gap; they only exercise the display, and no item is added, so rotation and counts are unchanged. `e2e-sein-ich` keeps no `noun`, so a wrong answer there shows no note.
10. **`reviewed` stays true** on edited items: the edit adds a fact about a noun already in the sentence and changes no answer. Genders: Mann m, Hund m, Tisch m, Frau f, Bruder m, Lampe f, Buch n, Kinder pl, Auto n, Tasche f, Haus n, Bus m, Bank f, Eltern pl, Schule f, Kind n, Freundin f, Wand f, Kino n. The user should skim the diff.
11. **Review findings** (all accepted): the class is defined (Decisions 3, 7); the guard lower-cases and pins counts; cycle 3 labels its no-note checks as guards behind a positive `Correct` and covers a choice gap; one axe scan of the note state; the whole-word shared predicate; the content check is a scripted comparison; `npm run verify` runs in cycle 1.
12. **Gate:** `npm run format`, `lint`, `check`, `test`; `npm run verify` in every cycle that touches the schema, e2e or content.

## Cycles (one commit each, suite green at every commit)

0. **Check (no commit).** Grep `e2e` and `src` for `Wrong. Expected`, `feedback`, `getByRole('status')`, `toHaveCount` on the status region and `keyboard.spec.ts` presses after feedback; confirm the touched list. Done when the list is confirmed.
1. **Red, then green: schema accepts `noun`.** Test in `validate.test.ts`: a typed item with `noun: { word: 'Bus', gender: 'masculine' }` and `Bus` in the sentence is valid (red: unknown key). Add `noun` to `itemFields` for both variants. Files: `schema.ts`, `validate.test.ts`. `npm run verify` passes.
2. **Red, then green: whole-word rule.** Test: a `noun` whose word is absent from the sentence is an error at `items.0.noun.word`, and `Kind` in a sentence that has only `Kindern` is an error. Add the shared predicate. Same files. Then guards (already satisfied by the strict objects, one commit): a choice item accepts `noun`; an unknown gender and an unknown key inside `noun` are each one error, using a word that is in the sentence.
3. **Red, then green: note text.** Unit tests for `genderNote`: the four genders give the four texts, an item without `noun` gives `null`. Files: `gender-note.ts`, `gender-note.test.ts`.
4. **Red, then green: shown after a wrong answer.** Add `noun` to the two fixture items. Failing e2e in `grammar.spec.ts`: a wrong typed answer on `/grammar/e2e-haben/practice` shows `gender-note` with `Hunger is masculine (der Hunger)`; a wrong choice on `e2e-sein-du` shows `Freund is masculine (der Freund)`. Guards (pass before the change): after a correct answer the `feedback` text is `Correct` and `gender-note` has count 0; a wrong answer on `e2e-sein-ich` shows no note. One axe scan in `a11y.spec.ts` after a wrong answer on `e2e-haben`, in both schemes like its neighbours. Add the paragraph in `GrammarPractice.svelte`. Files: `GrammarPractice.svelte`, the two fixtures, `grammar.spec.ts`, `a11y.spec.ts`. `npm run verify` passes; rerun the new tests 10 times.
5. **Guard, then content: A1.** Add the `it.each(LEVELS)` guard (Decision 7) with the per-level counts, parametrised to A1 only in this commit so it passes alone; red first (22 A1 items lack `noun`). Add `noun` to the 22 A1 items. A throwaway script (not committed) drops `noun` from every item of each edited file and deep-compares with `git show HEAD:<file>`. `npm run format`. Record the real counts in Deviations. Files: `content/a1/grammar/*.json`, `seed.test.ts`.
6. **Content: A2 and every level.** Add `noun` to the 12 A2 items, widen the guard to every level, same scripted check. Files: `content/a2/grammar/*.json`, `seed.test.ts`.
7. **Docs and final check.** `AGENTS.md`: Content gains the optional `noun` field, the whole-word rule, the guard and the exempt ids (`npm test` only); Grammar gains the note after a wrong answer, its test id and that it sits in the status region. `npm run verify` exits 0; record the totals under "Final results" in Deviations. Files: `AGENTS.md`, this plan.

## Tests touched by user-visible text

- `grammar.spec.ts:75,124,134,144,157,179` (`feedback` exact text) and `:256` (status text): unchanged, the note is a separate element and shows only on wrong answers of items with `noun`.
- `grammar.spec.ts:139-151` (wrong typed answer on `e2e-sein-ich`): no `noun`, so no note.
- `grammar.spec.ts:114-127` (wrong choice on `e2e-sein-du`): the item gains `noun`, so a note appears; the test checks only the `feedback` text and the filled sentence, so it still passes.
- `layout.spec.ts:514-550` (`wrongTypedGap` on `e2e-sein`, long answers): unchanged; the fixture item used there has no `noun`.
- `a11y.spec.ts:66` (wrong typed gap scan): `e2e-sein-ich`, unchanged. Cycle 4 adds a scan for the note state.
- New cases go in `grammar.spec.ts`, `a11y.spec.ts`, `validate.test.ts`, `gender-note.test.ts` and `seed.test.ts`.

## Deviations

- Cycles 1 and 2 (`16379c8`, `04cf730`): cycle 1 added the shape only (`NounSchema` with the `GENDERS` list, optional on both variants); cycle 2 added the whole-word rule, with the choice, invalid-gender, unknown-key and umlaut tests in the same commit. The guards the plan put in a separate commit shipped with the rule.
- Cycle 4 (`fb39737`): the choice test clicks `ist` with `exact: true` (a substring match also hit `bist`).
- Cycle 5 (`175e9b4`): the guard has a pinned-count table `[level, count]`, A1 only here, so it passes alone. 22 A1 items got `noun`; the scripted check (drop `noun`, deep-compare with `HEAD`, key order) found no differences.
- Cycle 6 (`fe53b24`): 12 A2 items got `noun`; the guard table widened to A1 24, A2 14, B1 0, B2 0 in the same commit as the content, so it has no red phase.

### Final results

`npm run verify` exits 0: 438 unit tests, 235 e2e tests.
