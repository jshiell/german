# Plan 100: Tidy the card controls

## Problem

`docs/todo.md:54`, item 42: "Suspend sits beside Reveal before the answer is shown, with no explanation. Move it away from the main action and say what it does. The four grade buttons look the same and do not hint at what they do; item 47 covers intervals and keys."

All card controls are in `src/lib/flashcards/CardExercise.svelte`, used by deck study, review and weak spots practice.

- Suspend is rendered straight after the Reveal button and before the "Typed" and "Listen" checkboxes (`CardExercise.svelte:224-232`). Both are inline buttons, so they sit side by side. Nothing says what it does.
- It is left out where `suspend` is not passed (weak spots, `docs/agents/study.md:14`) and during typed feedback (`:224`).
- A suspended card is left out of study and review (`src/lib/scheduling/queue.ts:105`) and of weak spots (`src/lib/review/weak-spots.ts:39-43`). The gender drill does not read `suspended`. It is brought back only from the "Suspended" list on its deck page (`src/routes/flashcards/[deck]/+page.svelte:77-95`).
- Suspending is per card, so one direction of a word: the save is under the card's own key (`src/lib/flashcards/review.ts:34-37`).
- The grade buttons are four identical filled buttons (`CardExercise.svelte:196-207`, `button` in `src/app.css`), flexed by `.grades button` (`app.css:186-189`). The `.grades` class is also used by gap options and gender articles (`GapExercise.svelte:141`, `gender/+page.svelte:118`), so grade styles need their own classes.

## Decisions

1. **Where does Suspend go?** At the bottom of the card, after the checkboxes, in its own block with space and a divider line above it. One rule, before and after the reveal. Not taken: a `<details>` "More" menu (hides it best, but costs two presses and new focus rules); the top of the card (away from Reveal, but first in the tab order).
2. **How is it explained?** A muted line under the button, always visible: "Takes only this card out of study and review, not the word's other cards. Unsuspend it on its deck page." The button is described by it. Not taken: a shorter line without "only this card" (a learner may expect the whole word to go, as with "I know this"); a `title` tooltip (nothing on touch); renaming the button. Known limit: Review does not name the card's deck, and naming it there would hint at the answer.
3. **Does "I know this" move too?** No. The item names only Suspend, and "I know this" is an answer to the card, so it stays with the grades.
4. **How do the grades say what they do?** A small second line in each button: Again "Forgot", Hard "Struggled", Good "Knew it", Easy "No effort". Not taken: one explanatory line under the group (the reader has to match words up); intervals, which are item 47.
5. **Are the hints part of the button's name?** Yes: "Good Knew it", and the description stays the card back. Chosen by the user. Not taken: `aria-hidden` hints added to the description (the visible words would be missing from the name, and the card back and hint would be read as one phrase).
6. **How do they look different?** Filled in a colour each: Again `--error`, Hard `--warning`, Good `--accent` (as now), Easy `--success`, all with `--on-accent` text. The labels and hints carry the meaning without colour. Not taken: coloured edges on outlined buttons (all four then look secondary).
7. **How are the grades laid out?** A grid: two rows of two below 30rem (480px), one row of four from there. Today they wrap 3+1 up to 375px, which would leave a large green Easy on its own. Chosen by the user. Not taken: keeping the wrap; a wider flex basis (still wraps 3+1 between about 456px and 599px).
8. **The 500ms guard on Suspend** (`CardExercise.svelte:92-102`) stays as it is. The button moves lower, so the ignored second tap of a double press can land on a different control: a checkbox, or in Review a choice of a following grammar gap (`src/routes/review/+page.svelte`), which is graded at once. The guard does not cover either today, so this is an accepted existing risk: a manual check and no code. Chosen by the user.

## Cycles (one commit each, suite green at every commit)

1. **Suspend moves to the bottom and says what it does.**
   - Red (`e2e/flashcards.spec.ts`): on the first card, Suspend has the accessible description of decision 2, that text is visible, and the button's top is at or below Reveal's bottom. On an English card, its top is at or below the "Typed" checkbox's bottom.
   - Change: in `CardExercise.svelte`, move the `{#if saveSuspended && !feedback}` block after the checkboxes, wrap the button and a `<p id="suspend-note" class="muted">` in `<div class="card-tools">`, add `aria-describedby`. `.card-tools` in `app.css`: space above, top border in `--border`, padding above.
   - Update in the same commit: `e2e/keyboard.spec.ts`, delete the Tab to Suspend and its expectation (`:92-93`), so the next Tab from Reveal reaches "Typed".
   - Same commit: `docs/agents/ui.md` says Suspend sits last, apart, with its explanation, and its "stays put" sentence (`:64`) and the comment at `CardExercise.svelte:95` become "is not rebuilt for the next card and can sit in the same place". In `docs/manual-checks.md`, the plan 66 entry no longer says "I know this" is next to Suspend, and the plan 80 double-tap entry gains: in Review, double-tap Suspend on a card followed by a choice gap, and note whether a choice is answered, which is an accepted risk (decision 8).
2. **Grades in a grid.**
   - Red (`e2e/layout.spec.ts`): at 375px the four grade buttons form two rows of two.
   - Change: class `grade-choices` on the "Grade" group; in `app.css`, after `.grades`, `.grades.grade-choices` is a grid of two equal columns, and four from `min-width: 30rem`. Gap options and gender articles keep `.grades` alone.
   - Same commit: `docs/agents/ui.md` records the grid.
   - Guard: four share a row at 1280px (`e2e/layout.spec.ts:366-376`); they stay inside 320px (`:352-354`).
3. **Grade hints.**
   - Red (`e2e/flashcards.spec.ts`): after Reveal, the four buttons of the "Grade" group have the exact names "Again Forgot", "Hard Struggled", "Good Knew it", "Easy No effort".
   - Change: a `hint` in `GRADES`; `{label} <span class="grade-hint">{hint}</span>` with the space kept; the span is a block at 0.8rem with line height 1.2; `.grade-choices button { padding-block: var(--space-1); }`, as two lines nearly fill 44px (not on `.grades button`, which also styles gap options and articles).
   - Update in the same commit: drop `exact` from the grade names at `e2e/layout.spec.ts:93-94` and in `gradeAs` (`e2e/flashcards.spec.ts:180`).
   - Guard (`e2e/layout.spec.ts`): at 320px and 480px, the narrowest width of each layout, no grade button has `scrollWidth` over `clientWidth`, since `expectInsideViewport` does not see text spilling out of a button.
   - Same commit: `docs/agents/ui.md` records the hints.
4. **Grade colours.**
   - Red (`e2e/layout.spec.ts`, in the describe block that has `tokenColour`): each grade button's background is its token of decision 6.
   - Change: `grade-again`, `grade-hard`, `grade-easy` classes set background and border colour in `app.css`. The hint inherits the text colour; it does not use `.muted` or `.note`.
   - Guard: the revealed-card axe scan in both schemes (`e2e/a11y.spec.ts`, "a revealed card") covers contrast.
   - Same commit: `docs/agents/ui.md` records the colours; item 42 leaves `docs/todo.md`; a check goes in `docs/manual-checks.md` for the grades on a phone (colours and hints by eye in both schemes, and the names as a screen reader reads them).

## Tests touched by user-visible text

- `e2e/keyboard.spec.ts:92-93`: Tab order from Reveal through Suspend to "Typed" (cycle 1).
- `e2e/layout.spec.ts:93-94`, `e2e/flashcards.spec.ts:180`: exact grade names (cycle 3).
- Unchanged, as Reveal to Suspend is still one Tab on a German card without voices: the other keyboard tests that reach Suspend, and `e2e/layout.spec.ts:294-301`.
- Unchanged, as string names match by substring: grade and Suspend clicks by name in `e2e/flashcards.spec.ts`, `e2e/review.spec.ts`, `e2e/history.spec.ts`, `e2e/speech.spec.ts`, `e2e/weak-spots.spec.ts`, `e2e/a11y.spec.ts`, `e2e/keyboard.spec.ts`, `e2e/sync.spec.ts`, `e2e/offline.spec.ts`, `e2e/verb-forms.spec.ts`, `e2e/seed.ts`, and the `gradeCards` callers in `e2e/home.spec.ts` and `e2e/lang.spec.ts`.
- Unchanged: the grade descriptions (`e2e/keyboard.spec.ts:27-29`); Suspend's background differs from Reveal's (`e2e/layout.spec.ts:540-549`).

## Deviations

- "Move Suspend below the card controls and say what it does": the last-card keyboard test (`e2e/keyboard.spec.ts`, "the heading takes focus when the last card is suspended") changed too, as its card is an English one, so Tab reaches "Typed" before Suspend.
