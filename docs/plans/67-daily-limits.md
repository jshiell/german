# Plan 67: Daily new-item settings

## Problem

`docs/todo.md` feature 3: the daily limits are fixed at 10 new cards and 5 new grammar points, and “Study more” raises them for one day only. The goal is that the learner sets both limits on Settings.

What the code does now:

- The limits are constants: `NEW_CARDS_PER_DAY` (`src/lib/flashcards/queue.ts:6`, used at `:25`) and `NEW_POINTS_PER_DAY` (`src/lib/grammar/queue.ts:6`, used at `:32`).
- `newAllowance` already takes `newPerDay` and `extra`, and gives `max(0, newPerDay + extra - used today)` (`src/lib/scheduling/queue.ts:73-82`).
- The queues are reached from three places: the study session’s `read()` (`src/lib/study/study-session.svelte.ts:85-95`), which calls each page’s `queueFor`; `studyCounts` (`src/lib/stats/due.ts:33`, `:44`, `:59`) for home (`src/routes/+page.svelte:49`); and `/review`, which offers nothing new.
- The card study page spreads the session’s input into `buildQueue`; the grammar practice page picks fields by name (`src/routes/grammar/practice/+page.svelte:19-20`).
- The level is the one stored setting that is exported (`src/lib/progress/schema.ts:62`). `replaceAll` and `exportData` handle it (`src/lib/progress/idb-store.ts:137-139`, `:164-173`). The allowance is device state, not exported.
- `CURRENT_SCHEMA_VERSION` is 1 and `MIGRATIONS` is empty (`src/lib/progress/schema.ts:56`, `src/lib/progress/export.ts:13`).
- The `settings` object store takes any key, so a new setting needs no IndexedDB version bump (`src/lib/progress/idb-store.ts:78-85`).
- Settings guards the level radios against failed and overlapping saves (`src/routes/settings/+page.svelte:43-59`), and an import moves the radio (`:78`).

## Decisions

- **How are limits chosen?** Two sets of radios: new cards 0, 5, 10, 20, 30 and new grammar points 0, 3, 5, 10. Defaults 10 and 5. — Asked; no invalid input, and 0 pauses new items while reviews continue.
- **“Study more” / “Practise more” step?** Stays 10 and 5. — Asked; works at a limit of 0.
- **Are the limits exported?** Yes. `schemaVersion` goes to 2; no IndexedDB bump. — Asked; a restored backup keeps the pace.
- **A v1 backup?** Imports with 10 and 5. — Asked; what the app did when it was made.
- **Limit lowered below today’s count?** No new items, and no “more” button if one step would not reach past what is done. No code. — Asked.
- **When does a change apply?** At once: the next queue built today uses it. An open study page picks it up on its next read. — Follows from reading the limit with the queue.
- **Scope of a limit?** One card limit and one point limit for all decks and levels, as now. — Unchanged behaviour.
- **Stored how?** Two `settings` keys, `newCardsPerDay` and `newPointsPerDay`, each falling back to its default when absent or not a whole number ≥ 0. — One key per radio group, so two quick saves cannot overwrite each other.
- **What is a valid limit?** Any whole number ≥ 0, as one `LimitSchema` in `scheduling/limits.ts` that stored reads, `setLimit` and the export schema all use. — Changing the offered choices later then needs no migration (a value outside the list shows no radio selected), and the store cannot export what it would refuse to import.
- **What does the v1 migration write?** The literals 10 and 5, not `DEFAULT_LIMITS`. — Changing the defaults later must not change what an old backup means.
- **Names on screen?** Legends “New cards a day” and “New grammar points a day”; status “Card limit saved” / “Grammar limit saved”; errors “Card limit not saved: …” / “Grammar limit not saved: …”. — Follows the level’s wording; neither legend contains “Level”, which tests find by substring.
- **Three radio groups with the same race handling** share one module, `src/routes/settings/saved-choice.svelte.ts`. — No triplicated save-and-revert logic. The repeated fieldset markup becomes a snippet if it stays simple.
- **Import between cycles 8 and 9** does not move the limit radios. Accepted. — It exists only on the unmerged branch (review finding rejected).

## Cycles (one commit each, suite green at every commit)

1. **The queues take a limit.** New `src/lib/scheduling/limits.ts`: `LimitSchema` (zod, whole number ≥ 0), `Limits { cards; points }`, `DEFAULT_LIMITS`, `CARD_LIMITS`, `POINT_LIMITS`. Red: `buildQueue` with `newPerDay: 2` returns two new cards; `buildPointQueue` likewise. Change: `buildQueue`, `newCardAllowance` and `buildPointQueue` take an optional `newPerDay`, defaulted by destructuring (so an explicit `undefined` also gets the default) from `DEFAULT_LIMITS`, which replaces both constants. Guard: with 20 done today, `newPerDay: 5` and `extra: 10` gives nothing new. Files: `scheduling/limits.ts`, `flashcards/queue.ts`, `flashcards/queue.test.ts`, `grammar/queue.ts`, `grammar/queue.test.ts` (see below), `scheduling/allowance.ts` (the comment at `:4` no longer holds).
2. **The counts take the limits.** Red: `studyCounts` with `limits: { cards: 0, points: 0 }` and nothing stored counts 0 and 0, with no first deck. Change: `studyCounts` takes optional `limits` and passes them on. Files: `stats/due.ts`, `stats/due.test.ts`.
3. **The store keeps the limits.** Red: in `store.contract.ts`, a new store gives `DEFAULT_LIMITS`; `setLimit('cards', 20)` survives a reopen and leaves `points` at 5; `setLimit` rejects -1 and 1.5. In `store.test.ts`, beside the malformed-allowance test (`:149`), a malformed stored limit reads as the default. Change: `getLimits()` and `setLimit(kind, value)` on `ProgressStore` and in `idb-store.ts`, both through `LimitSchema`. Files: `progress/store.ts`, `idb-store.ts`, `store.contract.ts`, `store.test.ts`.
4. **Export version 2.** One commit, since the format cannot change by halves. Red: `exportData` includes `settings.newPerDay`; `replaceAll` with 20 and 3 into a store holding other values gives 20 and 3; `parseExport` gives a v1 file 10 and 5; a v2 file with 20 and 3 keeps them; `held()` and `learner` (`export.test.ts:91-126`) include the limits, and the new sample `export-samples/v2.json` (same learner data as v1, limits 10 and 5) imports whole. Change: `settings` gains `newPerDay: { cards, points }`, `CURRENT_SCHEMA_VERSION` 2, `MIGRATIONS[1]` with literal 10 and 5, `exportData` (both keys read in its existing transaction, so the export stays one snapshot), `replaceAll`. `v1.json` is left alone. Files: `progress/schema.ts`, `export.ts`, `idb-store.ts`, `export.test.ts`, `store.contract.ts`, `export-samples/v2.json`, `e2e/settings.spec.ts`.
5. **Study and practice use the limit.** Red: in `study-session.test.ts`, with cards 7 and points 2 stored, a `cards` session calls `queueFor` with `newPerDay: 7` and a `points` session with 2. Guard: a session with no kind passes no `newPerDay`. The exact-argument assert at `:234` gains `newPerDay: 10`. Red e2e: a new `importLimits` helper in `e2e/seed.ts` imports a v2 export with level A1 and the given limits; with both 0, `/flashcards/a1-food/study` shows “Nothing to study” with “Study more (up to 10)”, and `/grammar/practice` shows “Nothing to practise” with “Practise more (up to 5)”. Change: `read()` loads the limits and passes `newPerDay` for the session’s kind (absent with no kind); `GrammarPractice`’s `queueFor` type and the practice page pass it on. The card study page needs no change. Files: `study/study-session.svelte.ts`, `study-session.test.ts`, `grammar/GrammarPractice.svelte`, `routes/grammar/practice/+page.svelte`, `e2e/seed.ts`, `e2e/flashcards.spec.ts`, `e2e/grammar.spec.ts`.
6. **Home counts use the limits.** Red e2e: after `importLimits` with zeros, home shows “0 to study” for both, “Nothing to study” and “Nothing to practise”. Change: home reads `getLimits()` and passes it to `studyCounts`. Files: `routes/+page.svelte`, `e2e/home.spec.ts`.
7. **Extract the saved choice (refactor).** Guarded by the level tests in `e2e/settings.spec.ts` (failed, overlapping and import cases), run at this commit: the unit tests run in node and do not show the getters are reactive. Red first for the module: `saved-choice.test.ts` covers save; `value` set before the first await; revert to the stored value on failure; a late `load` not moving a choice already made, then that save failing and reverting to the loaded value; two overlapping saves (fail then succeed, succeed then fail, both fail); `replace` clearing status and error. Change: `createSavedChoice(save)` with `value`, `saved`, `error`, `choose`, `load`, `replace`; the level uses it. No visible change. Files: `routes/settings/saved-choice.svelte.ts` and its test, `routes/settings/+page.svelte`.
8. **Choose the limits on Settings.** Red e2e: check 20 under “New cards a day” → “Card limit saved”, kept after reload; a failed save shows “Card limit not saved: Quota exceeded” and the stored radio stays. The same three checks for points (“Grammar limit …”). Radios are found within their group with `exact: true`. Change: two fieldsets using `createSavedChoice`, loaded on mount. Files: `routes/settings/+page.svelte`, `e2e/settings.spec.ts`.
9. **An import moves the limit radios.** Red e2e: with 20 chosen, importing a v2 file with 5 and 3 checks those; importing a v1 file checks 10 and 5. Guard: an import clears an earlier limit error. Change: `importProgress` calls `replace` for both. Files: `routes/settings/+page.svelte`, `e2e/settings.spec.ts`.
10. **Guards and docs.** `e2e/layout.spec.ts` “settings” test: each new radio label is a tap target, with the label found inside its group (`group.locator('label')`, `exact: true`), since 0, 5 and 10 appear in both (the 320px and axe checks already cover the page). `e2e/settings.spec.ts` export test: the chosen limits are in the file. README lines 34-35 and 40, including “update the app before importing a backup made by a newer one”; `docs/agents/progress-and-marking.md` (limits are exported; allowance is not); `docs/agents/study.md` (the limits are settings; lowering one below today’s count can leave no “more” button); remove item 3 from `docs/todo.md`.

## Tests touched by user-visible text

No existing string changes. Tests edited for the new format or names:

- `src/lib/grammar/queue.test.ts:3`, `:56` — `NEW_POINTS_PER_DAY` becomes `DEFAULT_LIMITS.points` (cycle 1).
- `src/lib/progress/export.test.ts` (cycle 4): `valid` (`:10-12`) becomes version 2 with `newPerDay`; the synthetic version 0 steps (`:34`, `:40`) run with `MIGRATIONS[1]` as well; “above the current one” (`:47`) becomes 3.
- `src/lib/progress/store.contract.ts:118-122` — version 2 and `newPerDay` (cycle 4).
- `e2e/settings.spec.ts:79` — exported `schemaVersion` 2 (cycle 4).
- `src/lib/study/study-session.test.ts:234` — the expected `queueFor` argument gains `newPerDay: 10` (cycle 5).
- The version 1 fixtures in `e2e/seed.ts`, `e2e/home.spec.ts:218` and `e2e/settings.spec.ts:28` stay; they now go through the migration.

## Deviations
