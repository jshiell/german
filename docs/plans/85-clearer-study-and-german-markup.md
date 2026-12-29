# Plan 85: Mark German, introduce new points, clearer feedback, honest home link

## Problem

`docs/todo.md` items 37 to 40. The page is `lang="en"`, so German needs its own `lang="de"`.

**37, unmarked German.**

- `de-en` card front and `en-de` card back pass no `lang` (`src/lib/flashcards/CardExercise.svelte:151-158`, `:188`). Verb-form cards already do (`:160`, `:190`).
- The answer box has no `lang` (`src/lib/marking/AnswerForm.svelte:28-37`). It only takes German: cards offer typing only where `typedAvailable` (`src/lib/flashcards/typed.ts:12-14`) or for dictation, and grammar typed gaps are German.
- Gap sentence, filled sentence and choice options have none (`src/lib/grammar/GapExercise.svelte`, the `GermanText` and `.grades` blocks); nor do word-order tiles (`src/lib/grammar/OrderAnswer.svelte`, both groups).
- German answers sit inside English sentences in `src/lib/marking/Feedback.svelte` and `src/lib/marking/WrongTyped.svelte`.
- The gender drill's noun, article buttons, expected article and ending note have none (`src/routes/flashcards/[deck]/gender/+page.svelte`).
- `GermanText` passes attributes to its `<p>`, so `lang` works there (`src/lib/glossary/GermanText.svelte`).

**38, untaught points.** `GrammarPractice.svelte` renders `GapExercise` straight from the queue; the explanation shows only after an answer. It shows no remaining count, unlike `src/routes/review/+page.svelte:52`. The study session already has `isNew(key)` (`src/lib/study/study-session.svelte.ts:163-167`).

**39, feedback.** Right and wrong share `.feedback`'s accent edge (`src/app.css:185-191`). A wrong choice says only "Wrong. Expected …" (`Feedback.svelte`; gender drill likewise). `Explanation` always renders in full after an answer.

**40, home counts.** The study link counts the first deck only (`src/lib/stats/due.ts`, `firstDeck`; `src/routes/+page.svelte:142`) and does not say so.

## Decisions

1. **Gap hints under `lang="de"`.** Hints are German ("(sein)") or English ("(the)"), and the data does not say which (`src/lib/glossary/words.ts`). *Recommended:* mark the whole sentence `de`, leave the hints, add a to-do item. Rationale: today the whole German sentence is read as English, which is far worse than an English hint read as German. Not taken: (b) wrap every hint in `lang=""`, which loses the German ones; (c) add a per-item field saying the hint's language, which means reviewing about 200 distinct hints.
2. **What else counts for item 37.** *Recommended:* only the places the item lists, plus the gender drill's ending note. Explanations, definition lines, the grammar gender note and the deck page's suspended list mix languages or are not listed; record them as one to-do item.
3. **How to introduce a point.** *Recommended:* a separate screen with title, explanation and a "Start" button. Rationale: the learner reads before seeing the question. Not taken: explanation above the first question (no extra press, but it pushes the question down a phone screen and leaves the answer in view).
4. **Where the introduction appears.** *Recommended:* only in mixed practice (`/grammar/practice`). On `/grammar/[point]/practice` the learner chose the point from its page, which shows the explanation. Not taken: both routes (one more press there, and most per-point specs would change). Review and weak spots never show new points.
5. **When a point counts as new.** *Recommended:* never graded and not suspended (`isNew`), and not yet started in this visit. A reload before the first answer shows the introduction again.
6. **Right and wrong.** *Recommended:* green edge for right, including "written with …", red edge for wrong. The words "Correct" and "Wrong." stay as the non-colour signal. Not taken: added ✓/✗ symbols (read aloud by screen readers, and repeat the words).
7. **Which option was picked.** *Recommended:* "Wrong. You chose X. Expected Y", for grammar choice items and the gender drill alike.
8. **Folding the explanation.** *Recommended:* a `<details>` headed "Explanation", closed after a right answer, open after a wrong one. Not taken: open a plain block when wrong and `<details>` only when right (two markups for one thing).
9. **Home link.** *Recommended:* "Study 2 cards in food", using the deck's topic as the deck pages do. Item 45 (study across decks) stays open. Not taken: build item 45 now (new route and queue); friendly topic names (item 41).

## Cycles (one commit each, suite green at every commit)

New language tests go in `e2e/lang.spec.ts`. They assert the `lang` attribute, which is what the page can promise; how a screen reader sounds is a manual check.

1. **Cards.** Red: `de-en` front and `en-de` back have `lang="de"`. Guard, after asserting the card shows: `en-de` front and `de-en` back have none. Add `lang="de"` in `CardExercise.svelte`.
2. **Answer box.** Red: the "Answer" box on a typed gap has `lang="de"`. Add it to the input in `AnswerForm.svelte`.
3. **Grammar question.** Red: gap sentence, filled sentence, each option button and each tile (before and after picking) have `lang="de"`. Change `GapExercise.svelte` and `OrderAnswer.svelte` (on the buttons, not the English-labelled groups).
4. **Feedback.** Red: after a wrong typed card, a wrong choice, a wrong word-order answer and an accepted-with-note answer (`Bin` for the e2e-sein item), each quoted German answer sits in a `lang="de"` element. Guard: "nothing" does not. Wrap them in `Feedback.svelte` and `WrongTyped.svelte` without changing the text; the existing exact-text specs guard the whitespace.
5. **Gender drill.** Red: noun, article buttons, expected article and the ending note's ending and article have `lang="de"`. Change the gender page, turning the verdict's template string into markup.
6. **Colours.** Red (`e2e/layout.spec.ts`): the left edge colour differs between a right and a wrong answer, for a grammar gap and the gender drill. Add `--success` (light and dark) to `src/app.css`, and a `right`/`wrong` class on `.feedback` in `Feedback.svelte` and the gender page.
7. **Picked option.** Red: the specs listed below expect "You chose". In `Feedback.svelte`, change the last `wrong` branch: only choice items reach it (cards pass `typed`; typed and built gaps take earlier branches). The gender page remembers the article pressed. Both the chosen and the expected word get `lang="de"`, asserted in `e2e/lang.spec.ts` for a grammar choice and the gender drill.
8. **Fold.** Red: the spec at `e2e/grammar.spec.ts:77` expects the explanation hidden after a right answer and visible once "Explanation" is opened. Guard: after a wrong one it is visible. Wrap `Explanation` in `<details>` in `GapExercise.svelte`; the point page is unchanged. `/review` and `/weak-spots` get the fold too, as they render `GapExercise`. In `e2e/a11y.spec.ts`, open the fold before the two visibility checks, so axe still scans it open.
9. **Count left.** Red: both practice routes show the count (`data-testid="progress"`), "1 point left" on a per-point route and "2 points left" in mixed practice. Add it to `GrammarPractice.svelte` as `plural(session.queue.length, 'point')` plus " left".
10. **Introduction.**
    - Red: on `/grammar/practice` a new point first shows its title and explanation, no sentence; "Start" is focused and its accessible description is the explanation; pressing it shows the question. The count of cycle 9 stays visible.
    - Red (375px wide, short enough that the introduction overflows): the title is in the viewport when the introduction appears. So "Start" takes focus with `preventScroll`. The e2e explanations are short, hence the low viewport. That plain `focus()` scrolls here is an unverified assumption until this test is red.
    - Red (`e2e/keyboard.spec.ts`): a held Enter on Next does not press "Start".
    - Guard, each after asserting the question shows: a point already answered, and the per-point route, show no introduction.
    - New `src/lib/grammar/PointIntro.svelte`: heading, `Explanation` wrapped in an element with an id (`Explanation` takes none), the "Start" button, and `<svelte:window onkeydown={ignoreRepeatedEnter}>` at its top level (`GapExercise` is not mounted then). `GrammarPractice.svelte` takes an `introduce` flag, set by `src/routes/grammar/practice/+page.svelte`, and keeps the keys started.
    - Specs: leave `answerTyped` alone (per-point tests share it) and add a helper that presses "Start". Call it before the first haben and first sein questions in `e2e/grammar.spec.ts:234`, `:254` and `e2e/home.spec.ts:168`; once (sein) at `grammar.spec.ts:292`; in `:327`'s test, before the sentence shows and again after the reload; once at `:527`.
    - Add an axe check of the introduction. Document it in `docs/agents/study.md`.
11. **Home link.** Red: the home link reads "Study 6 cards in food". Change `src/routes/+page.svelte`, and in the same commit the anchored name at `e2e/layout.spec.ts:216` to `/^Study \d+ cards? in food$/`.
12. **Close out.** (Docs, no test.) Tick items 37 to 40 in `docs/todo.md`, add the to-do items from decisions 1 and 2, in `docs/agents/ui.md` reword "stay plain" (line 22) to "stay plain (no word lookup)" and add the `lang` and fold rules, and add manual checks to `docs/manual-checks.md`: a screen reader reads German with a German voice (cycles 1 to 5); the two edge colours are easy to tell apart in light and dark (cycle 6).

## Tests touched by user-visible text

- "Wrong. Expected …" for a choice gains "You chose": `e2e/grammar.spec.ts:133`, `:196`; `e2e/flashcards.spec.ts:429`, `:511`.
- Explanation hidden after a right answer: `e2e/a11y.spec.ts:204`, `:280`. `e2e/grammar.spec.ts:87` (updated in cycle 8). `:101` reads text only and should still pass.
- Introduction in mixed practice: the tests at `e2e/grammar.spec.ts:234`, `:254` (with `finishLevelPractice`), `:292`, `:327`, `:527`, and `e2e/home.spec.ts:168`. Find any other by running the suite.
- Home link: `e2e/home.spec.ts:108`, `:190` and `e2e/layout.spec.ts:561` match by substring and still pass; `home.spec.ts:108` is tightened in cycle 11.
- Home link matched exactly: `e2e/layout.spec.ts:216` (updated in cycle 11).
- Unchanged text, guarded by cycle 4: `e2e/word-order.spec.ts:63`, `e2e/verb-forms.spec.ts:81`, `e2e/flashcards.spec.ts:269`, `:304`, `:376`, `e2e/grammar.spec.ts:159`.

## Deviations

- "Introduce a new grammar point before testing it": `preventScroll` alone leaves the title off screen when the page is already scrolled or very low, so the introduction also scrolls its heading into view. The small-screen test is 220px high and covers the introduction after Next too.
