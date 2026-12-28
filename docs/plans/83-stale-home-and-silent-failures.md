# Plan 83: Refresh a stale home and keep going after a failed save

## Problem

To-do items 17, 18 and 19 (`docs/todo.md`).

- **17. Home goes stale if left open overnight.** Home reads the store and the clock on opening and
  after a sync that brought something in (`src/routes/+page.svelte:64-67`), so due counts and the
  streak stay on yesterday. The layout already watches `visibilitychange`, but only to sync
  (`src/routes/+layout.svelte:15`), and a sync with nothing new does not reload home.
- **18. One failed save ends the session.** `createStudySession` has one `storeError`
  (`src/lib/study/study-session.svelte.ts:79`), set by a failed load and by every failed save
  (`fail` at `:113`, called from `more`, `grade`, `suspend` and `markKnown`). The study screens
  draw it instead of the exercise (`src/routes/flashcards/[deck]/study/+page.svelte:39`,
  `src/routes/review/+page.svelte:44`, `src/lib/grammar/GrammarPractice.svelte:44`,
  `src/routes/weak-spots/+page.svelte:43`).
- **19. A failed "Stop syncing" says nothing.** `stop()` does not catch
  (`src/lib/sync/syncer.svelte.ts:114-119`) and the button calls it bare
  (`src/routes/settings/Sync.svelte:52`). `docs/agents/progress-and-marking.md` requires every
  Settings action to catch and show its own failure.

## Decisions

- **When does home reload?** On every `visibilitychange`, as the layout does for sync. The
  reloader keeps the shown values if a later read fails (`src/lib/reloader.svelte.ts:25`), and the
  latest read wins.
  - Not taken: only when `document.visibilityState` is `visible`. It saves one read on leaving and
    adds a condition to test.
  - Not covered: a page that stays visible across midnight. That needs a timer; the to-do item asks
    for the return to the page. Other pages are left alone.
- **Which failures keep the exercise?** Failed writes: grading, Suspend, "I know this" and the
  grant behind "Study more". Anything that fails before the write has succeeded counts, including
  the reads that lead up to it (`getRecord`, `getAllowance`). Only a failed read at the start, or
  after a write that succeeded, replaces the screen: the to-do item asks for that on a failure to
  load, and it avoids saying "Not saved" about something that was saved.
- **What does the message say?** `Not saved, try again: <error>`, in `role="alert"`. It matches
  "Level not saved: …" in Settings, and does not double the full stop of a browser message that
  ends in one.
  - Not taken: keeping "Progress storage is unavailable", which does not say that the answer was
    lost, or that pressing again helps.
- **Where does it show?** Above the exercise, or above the finished screen for "Study more",
  staying at the top of the window while scrolled (`position: sticky`). On a phone, Next can be
  far below the top of the page.
  - Not taken: beside the pressed button, which changes every exercise component; and scrolling to
    the message, which moves the learner away from the button to press again.
- **When does the message go?** When the next save is attempted, after the guards that ignore a
  press. A second failure then shows it anew, so it is announced again.
  - Known limit: an answer that is marked wrong saves nothing until Next, so an older message stays
    on screen beside it until then.
- **What if "I know this" half-saves?** `markWordKnown` writes a word's two cards one at a time
  (`src/lib/flashcards/review.ts:107-113`). If the second write fails, pressing again marks only
  the second, which can leave the first on screen, and drops the second card's one-day delay.
  Left as a known limit, with a new to-do item: it needs a failure between two small writes.
  - Not taken: one transaction for both, which adds a store method and its contract test.
- **One component or three copies?** `src/lib/study/SaveError.svelte`, used by the three screens
  that save. Weak spots saves nothing (`src/routes/weak-spots/+page.svelte:17-18`), so it is left
  as it is. Item 23 (one shared card-or-gap component) stays a separate job.
- **Where is the stop failure caught?** In `Sync.svelte`, with its own message,
  `Syncing not stopped: <error>`. The "Not synced:" line stays for sync failures.
  - Not taken: catching in `stop()` into `syncer.error`, which needs a way to tell the two kinds
    apart to pick the prefix.
  - `stop()` cancels a pending sync before it clears the code, so after a failed stop that sync is
    not sent on its timer. The next change, return to the page or reconnection sends it; left as is.

## Cycles (one commit each, suite green at every commit)

0. **Commit this plan.**

1. **Home reloads when the page comes back (item 17).**
   - Red: `e2e/home.spec.ts`, in the streak block: with `page.clock.install`, review once, open
     home (`Streak: 1 day`), move the clock two days with `page.clock.setSystemTime`, dispatch
     `visibilitychange` on `document` without reloading; expect `Streak: 0 days`.
   - Green: `<svelte:document onvisibilitychange={() => void home.load()} />` in
     `src/routes/+page.svelte`.

2. **One storage-breaking helper for e2e (refactor).**
   - Guard: the existing tests stay green.
   - Move `breakStorage` and `repairStorage` from `e2e/settings.spec.ts:153-167` to `e2e/seed.ts`,
     adding `add` and `delete` to the methods, and use them for the inline copy at
     `e2e/flashcards.spec.ts:448-462`. The `persistence-status` wait stays in the Settings callers.

3. **A failed grade keeps the card (item 18).**
   - Red: in `study-session.test.ts`, "reports a failed save, keeps nothing and allows a retry"
     expects `saveError` to be `'disk full'` and `storeError` to be null, and `saveError` to be null
     after the retry. One e2e test each in `e2e/flashcards.spec.ts`, `e2e/review.spec.ts` and
     `e2e/grammar.spec.ts`: break `put`, answer, expect the `Not saved, try again:` alert with the
     exercise still there; repair, answer again, expect to move on and no alert. The grammar test
     also checks that a typed right answer stays in the box, and, in a short phone-sized window,
     that the alert is in the viewport after a failed Next on a wrong answer.
   - Green: add `saveError` to the session, set by `grade`'s catch and cleared when a grade starts;
     add `SaveError.svelte`, sticky with the page background, and show it in the three screens for
     every state but `storeError`, so that it covers the finished screen too. All three screens go
     in this commit, or a failed grade would show nothing on the ones left out.

4. **Suspend, "I know this" and "Study more" keep the screen too.**
   - Red: in `study-session.test.ts`, the three "reports a failed save" tests for `suspend`,
     `markKnown` and `more` expect `saveError`, with `storeError` null. In
     `e2e/flashcards.spec.ts`:
     - with `useUpAllowance`, break `put` and press "Study more" from the keyboard; expect the
       alert, the button still there and focused; repair, press again, expect a card and no alert;
     - break `put`, press Suspend, repair, press it again at once; expect the next card.
   - Guard: a failed read after a successful `markKnown`, and after a successful grant in `more`,
     still sets `storeError`.
   - Green: the three set `saveError` for a failure up to the write and clear it when they start;
     in `markKnown` and `more` the read that follows keeps `fail`. In `CardExercise.suspend`, a
     failed Suspend resets the 500ms guard (`src/lib/flashcards/CardExercise.svelte`). If the
     button loses focus while disabled (unverified assumption), `SessionDone` gives it back.

5. **A failed "Stop syncing" says so (item 19).**
   - Red: `e2e/sync.spec.ts`: start syncing, break `delete`, press "Stop syncing"; expect the alert
     `Syncing not stopped: Quota exceeded` and the code still shown; repair, press again, expect
     the first form and no alert.
   - Green: a `stop()` in `Sync.svelte` that clears the message, awaits `syncer.stop()` and catches
     with `errorMessage`.

6. **Docs.**
   - `docs/agents/study.md`: a failed save shows above the exercise and keeps it; a failed load
     replaces it.
   - `docs/agents/ui.md`: home reloads on `visibilitychange`.
   - `docs/manual-checks.md`: in "Storage cleared under an open page (plan 58)", an error after a
     save can now be pressed again in place. Add checks that a screen reader announces "Not saved"
     again on a second failure, and that home on a real phone shows new counts the next day.
   - `docs/todo.md`: remove items 17 to 19 and their line in "Suggested order" (renumbering that
     list, not the items), drop "One shared component would mean item 18 is fixed once" from item
     23, and add item 52, the half-saved "I know this".

## Tests touched by user-visible text

- `Progress storage is unavailable` is pinned for the level, Settings, sync-page and gender drill
  (`e2e/level.spec.ts:37`, `e2e/settings.spec.ts:359`, `:381`, `e2e/sync.spec.ts:230`,
  `e2e/flashcards.spec.ts:458`, `:495`). None is a study screen; all stay.
- `Not synced` is pinned in `e2e/sync.spec.ts:46`, `:96` and `e2e/a11y.spec.ts:310`; unchanged.
- "Stop syncing" is pressed in `e2e/sync.spec.ts:133`, `:153` and measured in
  `e2e/layout.spec.ts:707`; unchanged.
- `src/lib/study/study-session.test.ts:194`, `:329`, `:383`, `:504` assert `storeError` after a
  failed save. Cycles 2 and 3 change them to `saveError`, because the behaviour changes.

## Deviations

- Cycle 4's `SessionDone` focus step landed after cycle 6, in "Give Study more its focus back after a slow failure". Its condition did fire: the focus test in "Keep the screen when Suspend, I know this or Study more cannot be saved" passes only when the failure is quick, so the suite can fail on it at that commit and the two after it.
