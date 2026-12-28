# Plan 80: Suspend one card at a time, and forgive spaces and final punctuation

Line numbers are from `021fedb`. Items 13 and 14 of `docs/todo.md`, and item 15, which the fix for 13 needs.

## Problem

**Item 13: a double click or a double Enter on Suspend suspends two cards.** `CardExercise.svelte`
is not remounted for the next card (`src/lib/flashcards/CardExercise.svelte:74-82`), and the
Suspend button sits in its own `{#if}` block (`:208-210`), so the same button stays in place. When
the answer had not been revealed, Reveal is not remounted either, so its `focusOnMount` does not
run again and focus stays on Suspend. The session ignores a repeat only until `advance()`
(`src/lib/study/study-session.svelte.ts:160-174`, `:202-206`), which `next()` calls as soon as
the save ends.

**Item 14: extra spaces or a final `.`, `!` or `?` make a right answer wrong.** `normaliseAnswer`
only trims and applies NFC (`src/lib/marking/mark.ts:48-50`). Typed answers reach `mark` from
`markTyped` (`src/lib/flashcards/typed.ts:41`), `markForms` (`:59-60`) and `markGap`
(`src/lib/grammar/gap.ts:12`). `docs/agents/progress-and-marking.md` makes punctuation the
caller's concern. Three A2 phrases carry a `?` alternative to work around it
(`content/a2/words/phrases.json:15`, `:75`, `:87`); no other lemma, alternative, typed answer or
verb form in `content/` or `e2e/content/` ends in one of those marks. Word-order items already
ignore punctuation and spare spaces (`src/lib/grammar/order.ts:2-9`), and choices are exact.

## Decisions

- **Where does focus go after Suspend?** To the new card's own control: Reveal, or the answer box
  in Typed or Listen. The controls under the status region are wrapped in `{#key}` on a counter
  that `next()` raises, so their existing `focusOnMount` runs for every new card. Suspend and the
  checkboxes stay outside it.
- **What stops the second press of a double click?** A Suspend press within 500ms of the last
  accepted one does nothing, compared by `event.timeStamp` (no wall clock read). The last accepted
  press starts at `-Infinity`, as the time counts from page load. Not taken: `event.detail > 1`
  (no time window, but how touch double taps count is unverified); Undo (covers every mistake, but
  is item 46, a feature of its own).
- **Held Enter.** (User's answer.) With focus moving to Reveal, a held Enter on Suspend would
  reveal and then save Good on card after card, and in a review it would go on into grammar
  points. So a repeated Enter keydown is ignored while a card or a grammar exercise is shown, by
  one handler in `src/lib/focus.ts`. This also does item 15. Not taken: cards only.
- **Where are spaces collapsed?** In `normaliseAnswer`, used for the answer and the accepted
  answers, so marking, verb forms and the diff agree.
- **Where is final punctuation dropped?** In a new `markWritten` in `mark.ts`, used by the three
  typed paths. `mark` itself is unchanged apart from the spaces.
- **Is it dropped from accepted answers too?** Yes: the same run of `.`, `!`, `?` and spaces is
  removed from both sides, so a lemma or alternative written with a mark can still be answered. The
  `expected` answer shown, filled into a gap and spoken is then the form without the mark. Not
  taken: the answer only (a later "?" alternative would be unanswerable).
- **What does a wrong answer show?** The diff leaves the final mark out of "You wrote", as verb
  forms already leave out the pronoun, so it is not underlined as a mistake. An answer of only a
  mark shows as "nothing".
- **The three `?` alternatives** (user's answer) stay. Marking no longer needs them, but search
  does: the query keeps its "?" and matches them (`src/lib/search/search.ts:92`, `:153`). Not
  taken: removing them and dropping the mark from the search query.
- **Known limits, not fixed.** A double press of Enter on Suspend in Typed mode checks an empty
  box on the next card; nothing is saved until Next. In a review, if the next item is a grammar
  point, the second click of a double click can land on one of its controls, and on a choice item
  save a grade. After the last item, a held Enter still presses "Study more" on the summary.
- **`docs/todo.md`** has uncommitted review items. They are committed first, on their own, so that
  cycle 11's commit holds only the removal of items 13 to 15.

## Cycles (one commit each, suite green at every commit)

0. **Commit the to-do list as it is** (no test). Files: `docs/todo.md`, this plan.

1. **Focus follows the new card.** Red, in `e2e/keyboard.spec.ts`, two cases on
   `/flashcards/a1-food/study`: once Reveal is focused, Tab to Suspend and press Enter, and once
   the front reads "die Milch", Reveal is focused; on the English to German card with Typed ticked,
   click Suspend, and the answer box of the next card is focused. Change: `let turn = $state(0)`,
   raised in `next()`; `{#key turn}` around the `{#if feedback}…{/if}` chain
   (`CardExercise.svelte:159-207`). Files: `CardExercise.svelte`, `keyboard.spec.ts`.

2. **A held Enter does nothing more on a card.** Red, in `keyboard.spec.ts`: with Suspend focused,
   `keyboard.down('Enter')`; once Reveal is focused, `keyboard.down('Enter')` again (Playwright
   marks it `repeat`); Reveal is still focused and `back` has count 0. Then `keyboard.up('Enter')`
   and a fresh Enter show the back. Change: export `ignoreRepeatedEnter(event)` from
   `src/lib/focus.ts`, which calls `preventDefault()` when the key is Enter and `event.repeat`;
   `<svelte:window onkeydown={ignoreRepeatedEnter}>` in `CardExercise.svelte`. Files: `focus.ts`,
   `CardExercise.svelte`, `keyboard.spec.ts`.

3. **A held Enter stays in one verb form box.** Red, in `keyboard.spec.ts`: on the forms card of
   `/flashcards/b1-verbs/study` with Typed ticked, `keyboard.down('Enter')` in the first box; once
   the second is focused, `keyboard.down('Enter')` again; the second is still focused. Change:
   `FormsAnswerForm.svelte`'s own `onkeydown` returns early on `event.repeat` (it runs before the
   window listener). Files: `FormsAnswerForm.svelte`, `keyboard.spec.ts`.

4. **A held Enter does nothing more on a grammar exercise.** Red, in `keyboard.spec.ts`: on
   `/grammar/e2e-sein/practice`, type a wrong answer, `keyboard.down('Enter')`; once Next is
   focused, `keyboard.down('Enter')` again; the feedback is still shown. Then `keyboard.up` and a
   fresh Enter move on. Change: the same `<svelte:window>` handler in `GapExercise.svelte`. Files:
   `GapExercise.svelte`, `keyboard.spec.ts`.

5. **A double click suspends one card.** Red, in `e2e/flashcards.spec.ts`: `page.clock.install`,
   and once the first front shows, `pauseAt` a time an hour later (an earlier one throws). Click
   Suspend; once the front reads "die Milch", click it again; `runFor(1000)`; click it a third
   time. The front reads the third card. `clock.resume()`, then the deck page lists the first two
   cards as suspended and not the third. The paused clock holds `Event.timeStamp` still
   (Playwright's injected script takes it from its own `performance.now()`). Without the change a
   save still running could swallow a click and pass by luck, so see it fail over several runs
   (`--repeat-each 5`). Change: `suspend()` takes the event, returns early within 500ms of the last
   accepted press, and records `event.timeStamp` before the `await`. Files: `CardExercise.svelte`,
   `flashcards.spec.ts`.

6. **Extra spaces count as one.** Red, in `mark.test.ts`: replace "guard: whitespace inside the
   answer still counts" (`:74-80`), which pins the old behaviour, with `Guten  Morgen` being
   correct, and add an accepted answer with a double space. Change: `normaliseAnswer` also replaces
   each run of whitespace with one space, and `mark` uses it for the accepted answers. In
   `diff.test.ts`, move the `'  das  Brot '` row out of "keeps every character" (`:104-113`), whose
   expectation only trims, into its own test "counts a run of spaces as one". Files: `mark.ts`,
   `mark.test.ts`, `diff.test.ts`.

7. **A card ignores a final mark.** Red, in `typed.test.ts`: `markTyped` takes `Guten Morgen!` for
   a "Guten Morgen" card and `Viel Spaß !` for "Viel Spaß", and takes an answer without a mark for
   an alternative written with one, with `expected` the form without it. Guard, in `mark.test.ts`:
   `.` alone is wrong. Change: `withoutFinalPunctuation` and `markWritten` in `mark.ts`;
   `markTyped` calls `markWritten`. Files: `mark.ts`, `typed.ts`, both tests.

8. **Verb forms ignore it too.** Red, in `typed.test.ts`: `markForms` with `er geht.` is correct
   and reports `geht`, and `er.` counts as a blank box. Change: `markForms` drops the final mark
   before the pronoun (`LEADING_PRONOUN` needs a space or the end after it) and calls
   `markWritten`. Files: `typed.ts`, `typed.test.ts`.

9. **So does a typed gap.** Red, in `gap.test.ts`: `bin.` is correct for the typed item. Change:
   `markGap` calls `markWritten`. Files: `gap.ts`, `gap.test.ts`.

10. **The diff does not flag it.** Red, in `diff.test.ts`: `diffAnswer('Gutn Morgen!', 'Guten
    Morgen')` has no `!` in its answer segments. Change: `diffAnswer` uses
    `withoutFinalPunctuation`. Files: `diff.ts`, `diff.test.ts`.

11. **Docs** (no test).
    - `docs/agents/progress-and-marking.md`: runs of spaces count as one; typed answers go through
      `markWritten`, which drops a final `.`, `!` or `?` from both sides.
    - `docs/agents/ui.md`, Accessibility: a card's controls are remounted for each card so that
      focus follows; Suspend ignores a second press for 500ms; `ignoreRepeatedEnter` stops a held
      Enter on cards and grammar exercises.
    - `docs/manual-checks.md`: on a phone, a double tap on Suspend suspends one card.
    - `docs/todo.md`: remove items 13, 14 and 15; drop the first line of "Suggested order" and item
      15 from the third; in item 23 keep only item 18; drop "It would also soften item 13." from
      item 46.
    - Files: those four.

## Tests touched by user-visible text

None: no string changes. Behaviour changes touch these:

- `src/lib/marking/mark.test.ts:74-80` and `src/lib/marking/diff.test.ts:104-113`, updated in
  cycle 6.
- `src/lib/flashcards/typed.test.ts:151-156` (spaces around a pronoun) still holds.
- `e2e/history.spec.ts:63-68` suspends twice, with a page load between, so the 500ms window does
  not apply.
- `e2e/keyboard.spec.ts` presses Enter with `press`, which is never a repeat.
- `e2e/keyboard.spec.ts` and `e2e/layout.spec.ts:284-285` Tab from Reveal to Suspend; the order is
  unchanged.

## Deviations

- "Ignore a held Enter on a grammar exercise": the test types the right answer, not a wrong one. After
  a wrong answer Next saves before moving on, so "feedback still shown" passed without the change.
