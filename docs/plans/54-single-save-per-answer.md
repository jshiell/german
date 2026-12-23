# Plan 54: Save each answer once

Branch `54-single-save-per-answer`.

## Problem

R1 in `docs/todo.md`: a double-click saves two reviews. A new card needs two Goods to leave a session, so one double-click can finish it.

- Grading lives in the pages and nothing guards it: `save()`, called by `grade()` and `checkTyped()` (`src/routes/flashcards/[deck]/study/+page.svelte:46-57`, `:66-69`, `:82-88`), and `check()` (`src/lib/grammar/GrammarPractice.svelte:65-89`). Each reads the current item, awaits the save, and only then changes what is on screen, so the control stays usable during the save.
- `suspend()` is unguarded too and works from the same `session` (`+page.svelte:71-80`).
- Only "Study more" / "Practise more" is guarded, by `morePending` (`src/lib/study/study-session.svelte.ts:66-80`).
- The pages reach into the study session for `store`, `scheduler` and a writable `session` (`study-session.svelte.ts:93-113`; `+page.svelte:47`, `:60`, `:72`; `GrammarPractice.svelte:66`, `:98`).
- Spike on 2026-12-23 (throwaway, removed), e2e build in headless Chromium: a double-click wrote two log entries for a flashcard "Good", a typed grammar "Check" and a choice option. Two `click()` calls in one `evaluate` did the same for the flashcard "Good" and the choice option. Two mouse clicks 200 ms apart on "Good" wrote one entry: the second landed on empty space.

Unverified assumption: two `click()` calls in one `evaluate` on a submit button submit its form twice (the red runs of cycles 6 and 7 would show it).

## Decisions

1. **The study session holds the next session while feedback shows** (user). `grade()` saves, `advance()` moves on, and a second `grade()` is refused until then. Pages lose `store`, `scheduler` and the `session` setter.
2. **Extra clicks during a save are ignored** (user). No button is disabled and nothing changes on screen, so keyboard focus stays where it is.
3. **Saves only** (user). A second click that arrives after the save has finished is not filtered, even if a new control is then under the pointer (not observed).
4. **`grade()` and `suspend()` share one guard, and `advance()` is the only thing that changes the current item.** A page can then move on and reset its card state in one step. `more()` keeps `morePending`: it drives its button's `disabled` and is only offered when there is no item to grade.
5. **`review` and `suspend` are optional factory options**, like `step`, and the second type parameter has a default, so the existing tests stay as they are. Without the options `grade()` and `suspend()` do nothing.
6. **Neither the flag nor the kept session is `$state`.** Nothing on screen reads them.
7. **The reproducing e2e tests click twice inside one `evaluate`**, so the second click cannot arrive after the save. A further answer then shows the total, so no test waits on a timeout.

## Design

`createStudySession<T, R extends { dueAt: number } = { dueAt: number }>` gains:

- `review?: ({ store, scheduler, item, grade, now }) => Promise<R>` and `suspend?: ({ store, item, now }) => Promise<void>` options.
- `grade(name): Promise<R | undefined>`: does nothing while a save is running, while a kept session waits for `advance()`, or with no current item. Otherwise it saves through `review`, keeps `answer(session, name, saved.dueAt, now)` and returns `saved`. A failed save goes to `fail()`, keeps nothing and returns `undefined`.
- `suspend(): Promise<boolean>`: under the same guard, saves through `suspend`, then keeps `removeCurrent(session)`. `true` if it did; a failure goes to `fail()`.
- `advance()`: makes the kept session current; does nothing without one.
- `now` comes from the session's `clock`, so the pages stop using `systemClock`.

`fail()` stays public: `study-session.test.ts:189-197` uses it.

A failed save still replaces the card with the "Progress storage is unavailable" alert until a reload, as today. Retrying applies to the study session, not the pages.

## Cycles (one commit each, suite green at every commit)

1. **`grade()` saves and `advance()` moves on.** Test (`study-session.test.ts`): after `grade('good')`, `review` got the first item and `clock.now()`, and the current item is unchanged; after `advance()` it is the second. Change: the `review` option, `grade()` (no `catch` yet), `advance()`, the second type parameter with its default. Run `npm run check`. Files: `src/lib/study/study-session.svelte.ts`, `study-session.test.ts`.
2. **A grade during a save is ignored.** Test: two `grade()` calls without awaiting the first call `review` once, and the second resolves to `undefined`. Change: the busy flag, cleared in `finally`. Same files.
3. **A graded item cannot be graded again.** Test: `grade()`, then `grade()` again before `advance()`, calls `review` once; after `advance()` it saves again. Change: refuse while a session is kept. Same files.
4. **A failed save is reported.** Test: `review` rejects once; `grade()` resolves to `undefined`, `storeError` is set, `advance()` changes nothing, and the next `grade()` calls `review` again. Change: `catch` calls `fail()`. Same files.
5. **Flashcards grade through the study session.** Test (`e2e/flashcards.spec.ts`): on `a1-food`, reveal and click "Good" twice in one `evaluate`; after "die Milch" shows, reveal, "Easy", and wait for the next front; the review log holds 2 entries. It fails first, normally with 3 (the stray save can also leave the test timing out). Change:
   - pass `review: ({ item, ...rest }) => reviewCard({ card: item, ...rest })`;
   - replace `save()` and `grade()` with `study.grade`, then `study.advance()` and a new `resetCard()` run together;
   - `checkTyped` reads `typedAnswer` before the await, and `feedback` drops `next`; "Next" calls the same advance and reset;
   - `suspend()` keeps its own save until cycle 12 and uses `resetCard()`, so the `session` setter, `systemClock` and `removeCurrent` stay;
   - add `reviewLogCount(page)` to `e2e/seed.ts`: open `german-progress` without a version, count `reviewLog`, close. Call it only after the app has opened the store.

   Files: `+page.svelte`, `e2e/flashcards.spec.ts`, `e2e/seed.ts`.
6. **Typed flashcard check** (guard: cycle 5 covers it). Test (`e2e/flashcards.spec.ts`): `reachEnglishCards` (three "Easy"), tick "Typed", fill "Brot", click "Check" twice in one `evaluate`, "Next", untick "Typed", reveal, "Easy", wait for "to drink"; the log holds 5. Run it once against the page from before cycle 5 and see it fail. File: `e2e/flashcards.spec.ts`.
7. **Grammar grades through the study session.** Test (`e2e/grammar.spec.ts`): on `/grammar/e2e-haben/practice`, fill, click "Check" twice in one `evaluate`, "Next", answer the repeat, wait for its feedback; the log holds 2. It fails first, normally with 3. Change: `createStudySession<PointEntry, { dueAt: number; reps: number }>` with `review: ({ item, ...rest }) => reviewPoint({ point: item.point, ...rest })`; `check()` uses `study.grade`, then sets `reps` and `feedback` together, keeping the answered item and key; `advance()` calls `study.advance`; `FeedbackState` drops `next`. Files: `src/lib/grammar/GrammarPractice.svelte`, `e2e/grammar.spec.ts`.
8. **Choice gap** (guard: cycle 7 covers it). Test (`e2e/grammar.spec.ts`): on `/grammar/e2e-sein/practice`, fill "bin", "Check", "Next", click the wrong option "bin" twice in one `evaluate`, "Next", fill "bin", "Check", wait for feedback; the log holds 3. Run it once against the component from before cycle 7 and see it fail. File: `e2e/grammar.spec.ts`.
9. **`suspend()` drops the current item.** Test (`study-session.test.ts`): it calls the `suspend` option with the current item and `clock.now()` and resolves `true`; the current item changes only after `advance()`, with no grade counted. Change: the `suspend` option and method. Files: `study-session.svelte.ts`, `study-session.test.ts`.
10. **Suspend and grade exclude each other.** Test: a `grade()` during `suspend()` or before its `advance()`, and a `suspend()` during `grade()` or before its `advance()`, save nothing; a second `suspend()` during the first is ignored. Change: `suspend()` under the same guard. Same files.
11. **A failed suspend is reported.** Test: `suspend` rejects; `storeError` is set, it resolves `false` and `advance()` keeps the item. Change: `catch` calls `fail()`. Same files.
12. **Flashcard Suspend through the study session** (guard: `flashcards.spec.ts` "a suspended card leaves the queue and can be unsuspended"). Change: pass `suspend: ({ store, item, now }) => setSuspended({ store, card: item, suspended: true, now })`; the page runs `if (await study.suspend()) { study.advance(); resetCard(); }`. Drop the unused imports. File: `+page.svelte`.
13. **Remove the raw access** (refactor; `npm run check` is the test). Drop the `store`, `scheduler` and `set session` accessors. Add to `docs/agents/study.md`: study and practice screens save only through `grade()` and `suspend()`, which ignore repeats (the deck page still unsuspends directly). Remove R1 from `docs/todo.md` and fix its "Suggested order" line. Files: `study-session.svelte.ts`, `docs/agents/study.md`, `docs/todo.md`.

Playwright runs against `build/`, so rebuild (`CONTENT_DIR=e2e/content npm run build`) after each change to app code in cycles 5 to 8 and 12, including the runs against the old code.

## Tests touched by user-visible text

None: no user-visible string changes.

## Deviations

- The branch is `plan-54-single-save-per-answer`, not `54-single-save-per-answer`, as `/ship-plan` names it (from `86ab631`).
- `e2e/seed.ts` also gained `clickTwice(target)`, the shared form of the plan's two clicks in one `evaluate` (`8acf67a`).
