# Plan 65: Better typing

Branch `plan-65-better-typing`.

## Problem

`docs/todo.md:27`, feature 4: add ä/ö/ü/ß buttons; turn off autocorrect and auto-capitalisation on answer boxes; add an "I was right" override, as any typo counts as "Again".

Confirmed in the code:

- There are two answer boxes, each with its own form: typed English cards (`src/lib/flashcards/CardExercise.svelte:93-104`) and typed grammar gaps (`src/lib/grammar/GapExercise.svelte:87-97`). Both set only `autocomplete="off"`. Both components are used by the study pages and `/review`.
- A typed answer is saved on Check, before feedback shows (`CardExercise.svelte:54-59`, `GapExercise.svelte:36-45`), as Good or Again (`src/lib/marking/grade.ts:4-6`).
- The store can only add a review: `saveReview` puts the record and appends a log entry (`src/lib/progress/idb-store.ts:119-126`); `ProgressStore` has no way to take one back (`src/lib/progress/store.ts:5-23`).
- The session's `grade()` ignores a call while saving or before `advance()` (`src/lib/study/study-session.svelte.ts:111-114`), so a double-click saves once.
- A failed save sets `storeError` (`src/lib/study/study-session.svelte.ts:119-121`), and every host then shows the storage alert instead of the exercise (`src/routes/flashcards/[deck]/study/+page.svelte:36-37`, `src/lib/grammar/GrammarPractice.svelte:43-44`, `src/routes/review/+page.svelte:43-44`).
- `autocapitalize`, `autocorrect` and `spellcheck` are typed input attributes in Svelte (`node_modules/svelte/elements.d.ts:754,755,779`).

Unverified assumptions: that phones alter German input on these boxes today; that the attributes stop it; that cancelling `mousedown` keeps a phone's on-screen keyboard open. All three go to `docs/manual-checks.md`.

## Decisions

1. **A wrong typed answer is saved on Next** (user), as Again, or as Good on override. Correct answers still save on Check. Leaving the page before Next saves nothing, so the item stays due. The review is timed at Next, not at Check. A failed save shows the storage alert in place of the exercise, as today, and that answer is lost. No storage change.
2. **Any wrong typed answer can be overridden, as Good** (user). Choice gaps, the gender drill and self-graded cards have no override.
3. **The button says "I was right"** (user). It follows Next, styled `secondary`; Next keeps the focus.
4. **Four letters, ä ö ü ß** (user). Lower case only: a noun written with "ü" for "Ü" is accepted with the capitalisation note.
5. **One `AnswerForm` component** in `src/lib/marking/` holds the label, input, Check button and letter buttons, so both exercises behave alike.
6. **Letter buttons** form a group named "German letters", inside the form, after Check in DOM order (Enter already submits, so Tab order matters little) and outside the label. They are `type="button"`, styled `secondary`, in a plain `div`, not the `.grades` row, whose width would wrap the fourth letter on a narrow phone. They insert at the cursor, replace a selection and leave the focus in the box. They show on all devices.
7. **Attributes:** `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"`, beside `autocomplete="off"`.
8. **Marking is unchanged.** A typo is still marked wrong (`docs/plans/1-german-review-site.md:56`); the override is the learner's call.
9. **The log does not record that an override happened.** It holds `good`, so the export shape does not change.

## Cycles (one commit each, suite green at every commit)

1. **Extract `AnswerForm`.** Refactor, no new test. New `src/lib/marking/AnswerForm.svelte` with props `value` (bindable), `describedby` and `onsubmit`; it focuses its input on mount, calls `preventDefault()` on submit and calls `onsubmit()` with no arguments. `CardExercise.svelte` and `GapExercise.svelte` use it. Run the full e2e suite at this commit, as it is the only guard.
2. **No autocorrect.** Red: `e2e/grammar.spec.ts`, the Answer box at `/grammar/e2e-sein/practice` has the three attributes. Add them in `AnswerForm`.
3. **Insert a letter.** Red: `e2e/grammar.spec.ts`, type "Mdchen", move the cursor after "M", click "ä" (exact name, inside the "German letters" group), expect "Mädchen"; click Check and expect "Wrong. You wrote Mädchen. Expected bin". `AnswerForm` adds the four buttons; a click calls `setRangeText(letter, selectionStart, selectionEnd, 'end')` and copies `input.value` to `value`.
4. **Keyboard use.** Red: `e2e/keyboard.spec.ts`, Tab from the box to "ä" (past Check), press Enter, the box is focused. Call `input.focus()` after inserting.
5. **No blur on click.** Red: `e2e/grammar.spec.ts`, count `blur` events on the box, click "ä", expect none. Cancel `mousedown` on the buttons.
6. **Guards for the letters** (cycles 3–5 cover them). `e2e/flashcards.spec.ts`: on a typed card, a selection is replaced ("Kaese", select "ae", "ä" gives "Käse"). `e2e/layout.spec.ts`: each letter button is a tap target in the grammar session. `e2e/a11y.spec.ts`: no violations with a typed card's form open.
7. **A wrong card answer waits for Next.** Red: `e2e/flashcards.spec.ts`, after a wrong Check, once the feedback shows, `reviewLogCount` is still 3; after Next, once "milk" shows, it is 4. In `CardExercise`, a wrong result sets feedback marked unsaved without saving. Add `finish(grade)`: save, return if nothing was saved (`grade()` returned `undefined`), then `next()`. Next calls `finish(autoGrade(result))` while unsaved and `next()` otherwise, so a repeat click does nothing.
8. **Override a card.** Red: `e2e/flashcards.spec.ts`, wrong typed answer, "I was right", finish the session; the counts read Again 0 and Good 1. The button shows only while feedback is unsaved and calls `finish('good')`.
9. **A wrong gap answer waits for Next.** Red: `e2e/grammar.spec.ts`, after a wrong Check at `e2e-sein`, once the feedback shows, the log count is 0; after Next, once "Du ___ mein Freund." shows, it is 1. In `GapExercise`, the same as cycle 7 for typed items, with `gapGrade(result)`. Capture `entry.key` before the save; after it, `onreps`, `advance()` and the reset run with no `await` between them. A wrong choice still saves at once.
10. **Override a gap.** Red: `e2e/grammar.spec.ts`, answer "bist", "I was right", then choose "bist" on the next sentence and click Next; "2 reviewed" with Again 0 and Good 2.
11. **Guards for the override** (cycles 7–10 cover them).
    - No "I was right" after a correct typed answer or a wrong choice.
    - A double-click on "I was right" saves one review; so does a double-click on Next after a wrong answer.
    - "I was right" then Next in one task saves one review, graded Good.
    - A reload after a wrong Check shows the same item.
    - `e2e/keyboard.spec.ts`: Enter submits a wrong answer, Next is focused with the feedback still showing, Tab reaches "I was right", Enter presses it.
12. **Docs.**
    - `docs/agents/study.md`: a wrong typed answer is saved on Next or "I was right", not on Check.
    - `docs/agents/progress-and-marking.md`: the override grades Good and marking itself is unchanged.
    - `docs/agents/ui.md`: `AnswerForm.svelte` owns the answer box; the letter buttons cancel `mousedown` and return focus to it.
    - `README.md:34`: the letter buttons. `README.md:35`: amend "wrong ones as Again" to say a wrong typed answer counts as Again unless "I was right" is pressed.
    - `docs/manual-checks.md:22`: in the "storage cleared" step (a), answer correctly, or press Next, so that it still saves.
    - `docs/manual-checks.md`, new check: on a phone, the answer box neither corrects nor capitalises, and a letter button leaves the keyboard open.
    - `docs/todo.md`: remove item 4; make the suggested order "2, then 5" and its reason singular.
    - Run `npm run verify`.

## Tests touched by user-visible text

No existing test needs changing.

- "Answer", "Check" and "Next" are unchanged; no existing button query matches "ä", "ö", "ü", "ß" or "I was right".
- Existing tests that give a wrong typed answer and expect it saved already click Next (`e2e/flashcards.spec.ts:286-300`, `e2e/grammar.spec.ts:139-151`, `e2e/review.spec.ts`).
- `e2e/keyboard.spec.ts` never tabs on from the answer box.

## Deviations
