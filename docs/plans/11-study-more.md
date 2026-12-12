# Plan 11: Ask for more cards today

## Problem

The daily new-item limits (10 cards, 5 grammar points) cannot be lifted. The cap is a constant passed into `buildKeyedQueue` (`src/lib/flashcards/queue.ts:5`, `src/lib/grammar/queue.ts:6`, `src/lib/scheduling/queue.ts:36-58`), and it is counted from the distinct `card:` (or `point:`) keys first reviewed today, across all decks. A learner who has used the day's allowance sees "Nothing to study" (`src/routes/flashcards/[deck]/study/+page.svelte:110`) or "Nothing to practise" with no way to continue. This blocked reviewing the A1 pilot deck by deck.

The user wants to be able to ask for more, regardless of the content review.

What step 1 found:

- Device state already has a home: the `settings` object store holds `level` and `lastExportAt` (`src/lib/progress/idb-store.ts:49-51`, `:86-92`). `replaceAll` only rewrites `level` there (`:79-83`), so other keys survive an import, and `exportData` reads only `level` (`:105`). A new settings key needs **no** IndexedDB version bump and **no** export `schemaVersion` bump (AGENTS.md "Progress": only a change the export sees bumps both).
- `src/lib/progress/browser.ts` only caches `openProgressStore`; it does not wrap the store. Only `idb-store.ts` implements `ProgressStore`; the other tests use the real store over `fake-indexeddb`.
- `SessionDone.svelte` is shared by the study page and `GrammarPractice.svelte` and takes `result` and `emptyText` only.
- `studyCounts` (`src/lib/stats/due.ts:28-53`) must equal the queue lengths (AGENTS.md "Dashboard"), so it has to see the allowance too.
- The one-point page `/grammar/[point]/practice` passes `queueFor={() => [pointEntry(data.point)]}` (`src/routes/grammar/[point]/practice/+page.svelte:14`): it has no cap, so it needs no control.
- e2e fixtures are too small to reach a cap (food has 3 words = 6 cards; 2 points). The cap counts distinct keys by prefix only (`src/lib/scheduling/queue.ts:19-33`), and `ProgressExportSchema` accepts a log-only export with a `null` or set level (`src/lib/progress/schema.ts:52-72`). So an import holding 10 distinct `card:` keys (5 `point:` keys) dated at the fixed clock reaches the cap through the real import path.

## Decisions

1. **Persistence: rest of today, stored.** Device state in `settings` under the key `allowance` as `{ day, cards, points }` (extra items granted on `day`). Survives reload and an import; not exported (like `lastExportAt`). No version bumps. _User choice._
2. **Amount: one more day's worth per request.** +10 cards or +5 points per press, repeatable (`CARDS_STEP`, `POINTS_STEP`). _User choice._
3. **Placement: the empty and finished screens only.** A button inside `SessionDone`, on the deck study page and `/grammar/practice`. No home-page link. _User choice._
4. **Label: "Study more (up to 10)" and "Practise more (up to 5)".** Honest when fewer remain (food has 6 cards). _User choice._
5. **Focus: the button takes focus on the finished screen only** (the focused Good/Next is removed there, per the swap-in-place rule), not on the empty-on-load screen, so page load does not steal focus. _User choice._
6. **Stale days.** The stored `day` is the local `dayKey(now, timeZone)`. A different day reads as zero, and the next grant starts again from zero. No cleanup write.
7. **The cards allowance is global, like the cap.** One `cards` figure applies to every deck.
8. **The button shows only when pressing it would add something.** A pure helper `moreAvailable` compares the queue length with and without one more step; used by both pages.
9. **Pressing restarts the session.** It stores the grant, reloads records and log, rebuilds the queue (and, for grammar, the `reps` map) and starts a new `Session`; the previous run's "N reviewed" summary is replaced. Both pages use one `load()` shared by `onMount` and the press handler. The button is disabled while a press is in flight, so a double press cannot grant twice.
10. **A malformed stored value reads as no allowance** (`parseAllowance` returns `null`).
11. **The one-point grammar page gets no control** (it has no cap). `GrammarPractice` shows the button only when its caller passes `moreStep`.
12. **Home counts include the allowance**, so "Study N cards" and "Practise N points" still equal the queue lengths.
13. **Storage errors** reuse the existing `storeError` alert; no new states.
14. **e2e seeding helper** `e2e/seed.ts`: `page.clock.install` at a fixed midday instant with `test.use({ timezoneId: 'UTC' })`, then imports an export whose log holds N distinct `card:` (or `point:`) keys not in the deck under test, `at` equal to the clock instant, `settings.level: 'A1'`. Shared by the flashcards, grammar, home, keyboard and a11y specs.

## Cycles (one commit each, suite green at every commit)

1. **Allowance logic.** Failing test `src/lib/scheduling/allowance.test.ts` (explicit time zone): `extraToday(stored, now, tz)` is `{ cards: 0, points: 0 }` for `null` and for a stale `day`, and the stored figures for today; `grantMore(stored, 'cards', CARDS_STEP, now, tz)` adds to today's figure, starts from zero on a stale day and leaves the other figure alone; `parseAllowance(unknown)` returns `null` for missing fields, negative numbers, a non-string `day`, non-objects. Exports `CARDS_STEP = 10`, `POINTS_STEP = 5`. Files: `src/lib/scheduling/allowance.ts`, its test.
2. **Store the allowance.** Failing contract tests in `src/lib/progress/store.contract.ts`: `getAllowance()` is `null` on a new store; a set value round-trips and persists across reopen; `replaceAll` leaves it; `exportData` does not contain it (distinctive number, as the `lastExportAt` test does). Failing test in `store.test.ts`: `openDB` the same name, put junk under `settings`/`allowance`, `getAllowance()` is `null`. Change: `getAllowance`/`setAllowance` on `ProgressStore` (`store.ts`) and `idb-store.ts`, parsing with `parseAllowance`. `npm run check` finds any other implementer.
3. **Queues and counts accept the extra.** Failing tests: `src/lib/flashcards/queue.test.ts`, `src/lib/grammar/queue.test.ts`, `src/lib/stats/due.test.ts`: with the day's allowance used, `extra` adds that many new items; `studyCounts` takes `extra: { cards, points }` and equals the extended queue lengths. `extra` omitted behaves as before (guard). Change: optional `extra` on `buildKeyedQueue`, `buildQueue`, `buildPointQueue`, `studyCounts`. Files: those four and their tests.
4. **More-available helper.** Failing test `src/lib/scheduling/allowance.test.ts` (or `more.ts` beside it): `moreAvailable(build, extra, step)` is true only when building with `extra + step` is longer than with `extra`; false for a fully started deck. Files: the helper, its test.
5. **Flashcards: study more.** Failing e2e in `e2e/flashcards.spec.ts` using `e2e/seed.ts` (10 distinct `card:` keys not in food): "Nothing to study" and the "Study more (up to 10)" button show; press; a card shows; reload and cards are still offered; finish the cards (assert "6 reviewed" first), then the button count is 0. Failing step in `e2e/keyboard.spec.ts`: on the finished screen the button is focused; Enter, then Reveal is focused. Change: `SessionDone` takes optional `moreLabel`, `onMore` and `pending`; the study page reads `getAllowance`, builds with `extra`, uses `moreAvailable`, `load()` shared with `onMount`, button disabled while pending. Files: `src/lib/SessionDone.svelte`, the study page, `e2e/seed.ts`, specs. Rerun the new e2e tests 10x.
6. **Grammar: practise more.** Failing e2e in `e2e/grammar.spec.ts` (5 distinct `point:` keys, level A1): `/grammar/practice` shows "Practise more (up to 5)"; press; practise; the one-point page shows no button after "Session complete" (finish the point first: two correct answers). Change: `GrammarPractice` takes optional `moreStep`, passes `extra` to `queueFor`, rebuilds `reps` in a shared `load()`; the level page passes `POINTS_STEP`. Files: `src/lib/grammar/GrammarPractice.svelte`, `src/routes/grammar/practice/+page.svelte`, spec. Rerun 10x.
7. **Home counts.** Failing e2e in `e2e/home.spec.ts`: seed the cap, press the deck's more button, go home; "Study 6 cards" shows (positive loaded state first). Change: the home page reads `getAllowance` in `onMount` and passes `extraToday(...)` to `studyCounts`. Files: `src/routes/+page.svelte`, spec.
8. **a11y guard and docs.** Guard (no red): `e2e/a11y.spec.ts` scans the empty state with the button (via `e2e/seed.ts`), no rules disabled. AGENTS.md: the `allowance` key, device state outside the export and kept across imports, the step sizes, the button's placement and focus rule, the seeding helper.

## Tests touched by user-visible text

- `e2e/flashcards.spec.ts:75` "Nothing to study" (unchanged, still shown beside the button).
- `e2e/grammar.spec.ts:134` and `e2e/home.spec.ts:123` "Nothing to practise" (unchanged).
- `e2e/home.spec.ts` finds links by substring; the button is not on the home page, so its link-name rules are untouched.
- `e2e/keyboard.spec.ts` and `e2e/a11y.spec.ts` gain steps (cycles 5 and 8).
- Unit: `src/lib/flashcards/queue.test.ts`, `src/lib/grammar/queue.test.ts`, `src/lib/stats/due.test.ts`, `src/lib/progress/store.test.ts`.

## Deviations

- Cycle 5 (6b0102d): `SessionDone` takes one optional `more` object (`{ label, pending, onclick }`) instead of three props `moreLabel`, `onMore`, `pending`. Same behaviour.
- Cycle 7 (0b96c80): the home spec asserts the flashcards progress line ("… 0 to study", then "… 6 to study") rather than the "Study 6 cards" link. Both come from `studyCounts`; the fixture has one deck.
- Cycle 6 (27dd901): "the one-point page never offers more" is a smoke check, not a real guard: that page's `queueFor` ignores `extra`, so the code, not the test, enforces Decision 11.

## Final results

- `npm run verify` exit 0 after every cycle; last run 320 unit tests, 78 e2e tests.
- The new e2e tests in `flashcards`, `keyboard`, `grammar`, `home` and `a11y` specs were rerun 10x (`--repeat-each=10`) with no failures.
- Commit audit (Opus): all 8 cycles done, no unplanned changes.

