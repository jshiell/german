# Plan 44: Validate stored records on read

Item 8 of `docs/todo.md`. Branch `44-validate-records-on-read`.

## Problem

- `getRecord` and `listRecords` in `src/lib/progress/idb-store.ts` cast IndexedDB rows to `ProgressRecord` without parsing. `putRecord` and `saveReview` do parse (`ProgressRecordSchema`), so only a damaged or hand-edited row can reach a reader unchecked.
- `parseSchedule` (`src/lib/scheduling/schedule.ts`) returns `null` for anything unreadable, and callers treat `null` as a new card (`scheduling/queue.ts`, `scheduling/review.ts`, `stats/progress.ts`, `grammar/GrammarPractice.svelte`). A damaged schedule is therefore reset silently on the next grade, and the learner is never told.
- `setSuspended` (`flashcards/review.ts`) writes `schedule: existing?.schedule ?? {}`, so a never-reviewed suspended card legitimately holds `{}`. That must stay "absent", not "unreadable".
- Making `schedule` nullable would not help and would be the first migration on both version numbers (both 1). Not done.

## Verified before planning

- `ProgressStore` (`store.ts`) has no method for skipped rows; `exportData` reads raw rows with `getAll`, and import is strict (`z.array(ProgressRecordSchema)`), so an export holding a schema-failing row would be rejected whole.
- The import path accepts any JSON-valued `schedule`, so e2e can seed a malformed-but-JSON schedule by import. A row failing the record schema can only be written raw (via `idb`) in unit tests.
- Study pages read records only through `createStudySession.load()` (`listRecords`), `reviewItem` and `setSuspended` (`getRecord`), so they inherit the filtering. Home reads `listRecords` directly.
- Existing guards: `grammar/queue.test.ts:90` ("treats an unreadable schedule as new (guard: shared queue)") and the "an unreadable schedule" row of the `it.each` in `stats/progress.test.ts`.

## Decisions

1. **Scope: rows and schedules.** Rows failing `ProgressRecordSchema` are skipped on read (as if absent). Records whose `schedule` is non-empty and fails `parseSchedule` are "unreadable". An empty `{}` schedule (the never-reviewed suspended shape) is "absent".
2. **Behaviour: treat as new, and say so.** Queue and grading behaviour is unchanged (the learner is never locked out; the next grade overwrites the damaged schedule). The count is surfaced. A record with an unreadable schedule still exports raw, so "export first" works for it.
3. **Surface: home status note only.** One `<p class="status">`, the last child of `[data-testid=dashboard]`, shown whenever the count is above 0, with or without a stored level. No `<li>`, no link, no new route, no `e2e/pages.ts` row. It is a `<p>`, so the `getByRole('link')` lookups for "Flashcards", "Grammar" and "Settings" cannot match it.
4. **Store API: additive.** `listRecords()` keeps its type and returns valid rows only; `getRecord` returns `undefined` for an invalid row; new `countSkippedRecords(): Promise<number>` counts rows failing the schema. This widens `ProgressStore` (todo item 7).
5. **Export drops invalid rows** (review finding, accepted). `exportData` returns valid rows only, so a backup always re-imports. The dropped row's content is lost. Re-importing clears a skipped row that no grade would overwrite; a skipped row whose key matches a real card or point is also overwritten by its next grade.
6. **`parseSchedule` keeps its `Schedule | null` contract.** A new pure helper `unreadableScheduleCount(records: { schedule: unknown }[])` in `scheduling/schedule.ts` does the tri-state; typed structurally so scheduling does not import progress.
7. **Home count** = `countSkippedRecords()` + `unreadableScheduleCount(records)`. Text: `1 saved item could not be read and was treated as new.` / `N saved items could not be read and were treated as new.` The page picks the two strings itself (`plural` cannot inflect the verb).
8. **`hasProgress` still counts raw rows** (accepted): an invalid row can still trigger the export reminder. Documented in AGENTS.md.
9. **A suspended card with an unreadable schedule** is copied forward by `setSuspended` and stays counted. Accepted: it is still damaged data worth reporting.
10. **No version bump** (IndexedDB or export): the stored shape is unchanged.

## Cycles (one commit each, suite green at every commit)

1. **`unreadableScheduleCount`.** Red: unit tests in `schedule.test.ts`: `{}` counts 0; `{}` on a suspended record counts 0; a valid serialised schedule counts 0; `{ nonsense: true }` counts 1; `{ due: '2026-01-02T00:00:00.000Z' }` (the contract fixture shape) counts 1; a mixed list counts only the unreadable. Add the helper. Files: `scheduling/schedule.ts`, `scheduling/schedule.test.ts`.
2. **Reads skip invalid rows.** Red: in `store.test.ts`, write a raw key-mismatch row with `openDB(name, 1)` (same pattern as the allowance test), beside a valid row; `listRecords` returns only the valid one and `getRecord(badKey)` is `undefined`. Implement with `ProgressRecordSchema.safeParse`. Files: `idb-store.ts`, `store.test.ts`.
3. **`countSkippedRecords`.** Red: contract test in `store.contract.ts`: 0 on a fresh store and after valid puts. IndexedDB test in `store.test.ts`: 1 after a raw invalid row; 0 again after a valid `putRecord` on the same key. Add to the interface and implementation; fix any `ProgressStore` implementer `svelte-check` flags (the `study-session.test.ts` fakes spread a real store and inherit it). Files: `store.ts`, `idb-store.ts`, `store.contract.ts`, `store.test.ts`.
4. **Export drops invalid rows.** Red: IndexedDB test: raw invalid row plus a valid row, then `exportData`; `parseExport(JSON.stringify(data)).ok` is true and only the valid row is present. Implement. Files: `idb-store.ts`, `store.test.ts`.
5. **Home note.** Red e2e in `home.spec.ts`, importing through the settings page (inline `setInputFiles`, or an `importProgress(page, data)` helper in `e2e/seed.ts`; if `useUpAllowance` is refactored onto it, do that in a separate commit):
   - (a) Level A1, one fixture card key (a de-en card from `e2e/content/a1/words/`) with schedule `{ "nonsense": true }`: dashboard visible, the note visible, and the flashcards progress line shows the card not started (confirm the fixture counts when writing).
   - (b) The same key with `schedule: {}` and `suspended: true`: dashboard visible, then the note has count 0.
   Implement in `src/routes/+page.svelte` (add `countSkippedRecords()` to the `Promise.all`). Files: `+page.svelte`, `e2e/home.spec.ts`, maybe `e2e/seed.ts`.
6. **Docs.** AGENTS.md: Progress (reads validate, `countSkippedRecords`, export drops invalid rows, `hasProgress` still raw, a re-import clears an orphan row); Flashcards and scheduling (the `parseSchedule` line: absent `{}` versus unreadable, `unreadableScheduleCount`); Dashboard (the note, its place, no `<li>` or link). Name only files that exist (the `agents-doc` check). Remove todo item 8 (items 4, 5, 7 keep their numbers). Docs only, TDD-exempt. Files: `AGENTS.md`, `docs/todo.md`.

## Tests touched by user-visible text

- `e2e/home.spec.ts`: the link lookups by role ("Flashcards", "Grammar", "Settings"), the `/^(Study|Practise)/` links, `getByText('Nothing to practise')`, and the list-item assertion; the note matches none of them.
- `src/lib/progress/store.contract.ts`, `store.test.ts`: extended, not changed.
- `stats/progress.test.ts` ("an unreadable schedule" row) and `grammar/queue.test.ts:90`: unchanged; they guard decision 2.

## Deviations
