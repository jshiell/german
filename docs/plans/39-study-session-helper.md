# Plan 39: shared study session helper and feedback component

Item 1 of `docs/todo.md`. Branch `39-study-session`. No user-visible change: the e2e specs are the guard for every page edit.

## Problem

The flashcard study page (`src/routes/flashcards/[deck]/study/+page.svelte`) and `src/lib/grammar/GrammarPractice.svelte` repeat the same session plumbing:

- `onMount` opens the store, creates the scheduler, calls `load()` (`study/+page.svelte:52-60`, `GrammarPractice.svelte:72-80`).
- `load()` reads records, log and allowance, applies `extraToday`, sets `moreAvailableNow`, and starts a session (`study/+page.svelte:63-77`, `GrammarPractice.svelte:83-99`). Grammar also builds a `reps` map from the records (`:95-97`) and zeroes `extra` when `moreStep` is undefined (`:92`).
- `studyMore` / `practiseMore` repeat the pending flag, `grantMore`, `load()` and the `storeError` catch (`study/+page.svelte:79-90`, `GrammarPractice.svelte:101-112`).
- Every catch repeats `error instanceof Error ? error.message : String(error)`: seven sites (flashcards `:57`, `:85`, `:106`, `:129`; grammar `:77`, `:107`, `:134`).
- The feedback paragraph repeats the correct / accepted-with-note / wrong branches (`study/+page.svelte:175-186`, `GrammarPractice.svelte:169-181`). Grammar uses `WrongTyped` only for typed items and `Wrong. Expected X` for choice items; flashcard feedback only exists for typed answers.

Verified before planning:

- No `.svelte.ts` module exists yet. A spike (deleted) showed `$state` and `$derived` run under Vitest in the `node` environment with the current `vite.config.ts`, so a `.svelte.ts` helper is unit-testable. Unverified: that the unit tests can observe reactivity (they may compile in server mode), so e2e is the reactivity guard; and that `eslint.config.js` (`parserOptions.parser` is set only for `**/*.svelte`, line 17) lints `*.svelte.ts`.
- The store opens through `getProgressStore()` (`progress/browser.ts`), memoised and rejecting-resets; it must be called only from `onMount` (AGENTS.md). `openProgressStore({ name })` plus `fake-indexeddb/auto` is the existing test pattern; it returns an object literal, so a test can spread it and override one method.
- `Session<T>` stays in `flashcards/session.ts` (todo item 3 moves it separately). `answer()` puts the same queue element back on a repeat (`session.ts`), so a repeated point's `entry` keeps its identity: the sentence changes only because `reps` changes.
- Grading stays in the pages: flashcards has Suspend and Reveal-then-self-grade; grammar grades per gap.
- Component markup is not unit-testable (Vitest `node`), so `Feedback.svelte` is pinned only by e2e. Playwright `toHaveText(string)` normalises whitespace, so exact whitespace is pinned only up to that.

## Decisions

1. **Scope** (user): both the session helper and `Feedback.svelte`. Item 7 (narrower `ProgressStore` type) is left for later.
2. **Injection** (user): the helper takes optional `openStore` and `makeScheduler` (defaults `getProgressStore`, `createScheduler`) and a `clock` (default `systemClock`), so its logic is tested with fake-indexeddb. Nothing opens at creation; `start()` does the opening, and pages call it from `onMount`. `start()` never rejects: every failure, including a rejecting load, goes to `storeError`.
3. **Location**: `src/lib/study/study-session.svelte.ts` (test beside it) and `src/lib/marking/Feedback.svelte` (next to `WrongTyped.svelte`, which it renders).
4. **API**: `createStudySession<T extends { key: string }>(options)` where `options` is `{ kind: 'cards' | 'points'; queueFor(input: { records; log; now; extra }): T[]; step?: number; openStore?; makeScheduler?; clock? }`. It returns an object with getters `session` (also a setter, because pages advance it after grading), `records`, `store`, `scheduler`, `storeError`, `moreAvailable`, `morePending`, and methods `start()`, `more()`, `fail(error)`. `fail` stores the message (`Error` message or `String(error)`), so the formatting lives once; the pages' own catches call it. Props must be read live: grammar passes `queueFor: (input) => queueFor(input)` and `get step() { return moreStep; }`; flashcards' `queueFor` reads `data.deck` at call time (`(input) => buildQueue({ cards: cardsForDeck(data.deck), ...input })`).
5. **Records** (review 9): `records` is a `$state.raw` field set in `load()`, replaced wholesale.
6. **`reps`** (review 1): in grammar, `reps` is `$derived` from `study.records` (via `parseSchedule`), and after a save the page reassigns it, `reps = { ...reps, [entry.key]: saved.reps }` (a `$derived` may be reassigned from Svelte 5.25; the repo has `^5.60.2`). In-place mutation of a `$derived` would not trigger, and the repeated point would keep its sentence (`grammar.spec.ts:103`, `:139` guard this). The override is dropped when `more()` reloads `records`, which is right because the reread records hold the saved reps. Rejected alternative: an `onLoad(records)` hook, which adds API.
7. **`extra` without a step**: `extra` is `0` and `moreAvailable` false when `step` is undefined (today's grammar one-point page); with a step, `extra` is `extraToday(stored, now)[kind]`.
8. **`Feedback.svelte`** takes `{ result: MarkResult; answer: string; typed: boolean }` and renders the `<p class="feedback" data-testid="feedback">` only, copied verbatim. The `role="status"` div and the grammar `gender-note` stay in the pages (note stays inside the status div, outside the `feedback` paragraph). `WrongTyped` keeps its `prettier-ignore`. Flashcards passes `typed` as `true`. Grammar's local `interface Feedback` becomes `FeedbackState` in the same commit (review 2), else the import conflicts.
9. **Verification per commit** (review 3): cycles 5-8 are guarded only by e2e, so `npm run verify` runs before each of those commits, not only the last.
10. **Lint** (review 12): cycle 1 runs `npm run lint` and `npm run check`; if lint cannot parse `*.svelte.ts`, add `'**/*.svelte.ts'` to the `files` glob in `eslint.config.js` in that commit.
11. **Time zone** (review 10): the helper takes no `timeZone` option. Cycle 2 tests build allowance days with `dayKey(now)` and `dayKey(now - 3 * 24 * 3600 * 1000)` (same default zone as `extraToday`), never literal dates.
12. **Rejected review finding 8**: a pre-refactor guard commit asserting raw `textContent` of the feedback paragraph. The markup is copied verbatim, `.feedback` is not `pre-wrap`, and Svelte collapses block-edge whitespace the same way inside a component, so the extra commit buys little. Whitespace stays pinned only up to e2e normalisation.
13. **Docs**: AGENTS.md's "Shared by flashcards and grammar" line gains the helper and `Feedback.svelte`, and the `onMount`/`getProgressStore` rule is restated in terms of `start()`. Item 1 is removed from `docs/todo.md` in the last commit.

## Cycles (one commit each, suite green at every commit)

Unit tests live in `src/lib/study/study-session.test.ts`, use `import 'fake-indexeddb/auto'`, a unique database name per test, `openProgressStore`, the real `createScheduler`, and `fixedClock`.

1. **Red: creating opens nothing; `start()` loads a session.** Test: with an `openStore` spy, creating the helper does not call it; after `await start()`, `session.queue` equals what `queueFor` returned for the stored records, and `records` holds the stored records. Minimal `createStudySession` with `start()` and `load()`. Run `npm run lint` and `npm run check` (decision 10). Files: `study-session.svelte.ts`, `study-session.test.ts`, possibly `eslint.config.js`.
2. **Red: allowance.** Red tests: with `step` 10 and a stored allowance for today, `queueFor` receives `extra` equal to the stored count for the `kind`; `moreAvailable` is true only when a step would add to the queue. Guards (cycle 1's `extra` of 0 already passes them): a grant from another day gives `extra` 0; with no `step`, `extra` is 0 and `moreAvailable` false even if an allowance is stored. Days per decision 11. Add `extraToday`, `moreAvailable` to `load()`.
3. **Red: `more()`.** Tests: it stores `grantMore(…, kind, step, now)`, reloads the session, and `queueFor` next sees the larger `extra`; `morePending` is true during the call and false after; a second call while pending does nothing; when `setAllowance` rejects, `storeError` carries the message and `morePending` returns to false; with no `step` it does nothing. Add `more()`.
4. **Red: failures.** Tests: `start()` resolves (never rejects) and sets `storeError` when `openStore` rejects, when `makeScheduler` rejects, and when the store's `listRecords` rejects (spread of the real store with that method overridden); `fail(new Error('x'))` gives `'x'`, `fail(42)` gives `'42'`. Add the catch in `start()` and `fail`.
5. **Guard: flashcards page uses the helper.** `createStudySession({ kind: 'cards', step: CARDS_STEP, queueFor })` with `queueFor` per decision 4; `onMount(() => study.start())`; `studyMore` becomes `study.more`; the page's catches call `study.fail`; the page keeps `save`, `grade`, `suspend`, `checkTyped`, `advance` using `study.store`, `study.scheduler` and `study.session`. Run `npm run verify` first. Covered by `e2e/flashcards.spec.ts`, `keyboard.spec.ts`, `a11y.spec.ts`, `layout.spec.ts`. Files: `study/+page.svelte`.
6. **Guard: grammar uses the helper.** Same, with `kind: 'points'`, wrapped `queueFor` and a `step` getter (decision 4), `reps` per decision 6. Run `npm run verify` first. Covered by `e2e/grammar.spec.ts` (`:103`, `:139` are the reactivity guard) and the specs above. Files: `GrammarPractice.svelte`.
7. **Guard: `Feedback.svelte`, flashcards.** Extract the paragraph into `marking/Feedback.svelte` with the three props; the flashcard page renders it with `typed` true inside its existing `role="status"` div. Run `npm run verify` first. Files: `Feedback.svelte`, `study/+page.svelte`.
8. **Guard: `Feedback.svelte`, grammar.** `GrammarPractice.svelte` renders it with `typed={feedback.item.type === 'typed'}`; the gender note stays after it inside the status div; rename `interface Feedback` to `FeedbackState`. Run `npm run verify` first. Files: `GrammarPractice.svelte`.
9. **Docs.** Update AGENTS.md as in decision 13; delete item 1 from `docs/todo.md`. Run `npm run verify` after this commit. Files: `AGENTS.md`, `docs/todo.md`.

## Tests touched by user-visible text

No text changes. Specs pinning the moved markup (all must pass unchanged at cycles 5-8):

- `e2e/flashcards.spec.ts`: `Correct` status (:246), `Correct, written with different capitalisation. Expected Brot` (:259), `Wrong. You wrote Käse. Expected das Brot` (:294), `.miss` spans (:312-313), `Wrong. You wrote nothing. Expected das Brot` (:323), `Wrong. Expected die` (:357, gender drill, not touched).
- `e2e/grammar.spec.ts`: `Wrong. Expected bist` (:124, :172), `Correct, written with different capitalisation. Expected bin` (:135), `Wrong. You wrote bist. Expected bin` (:144), `.miss` spans (:145-146), `Wrong.` (:158, :190), typed answers via `answerTyped` (:181, :198), repeated-point sentence (:103, :139).
- `e2e/layout.spec.ts:534`, plus `keyboard.spec.ts` and `a11y.spec.ts` (focus order, titles, axe) which exercise both pages.

## Deviations

- Cycle 6 (abb5deb): the `interface Feedback` rename to `FeedbackState` landed here, not in cycle 8, because the page already declared the interface when the helper commit touched it; cycle 8 needed no rename.
- Cycle 1 (fcd1d58): `storeError` was declared `const` to satisfy `prefer-const` until cycle 3 (641a2c2) added the internal `fail()`; cycle 4 (a731477) exposed it.
- Cycle 3 (641a2c2): `more()` re-reads the allowance with `store.getAllowance()` instead of keeping the copy `load()` read.
- Cycle 9 (e6b144d): the remaining todo items keep their numbers 2-8.
