# Plan 47: Validate review log entries

Item 9 of `docs/todo.md`. Branch `47-validate-review-log`.

## Problem

- `exportData` (`src/lib/progress/idb-store.ts:124-138`) filters records through `validRecords` but writes `reviewLog` as `getAll` returns it. Import parses `z.array(ReviewLogEntrySchema)` (`schema.ts:61`), so one damaged entry rejects the whole backup. The export file is the only backup path.
- `listReviewLog` (`idb-store.ts:90`) casts the rows unchecked. It feeds `currentStreak` and `studyCounts` on the home page (`src/routes/+page.svelte:34,41,49`) and the study queue (`src/lib/study/study-session.svelte.ts:51`). `dayKey` throws `RangeError: Invalid time value` for a `NaN` or non-numeric string `at` (spike), so such an entry also breaks those pages.
- `saveReview` (`idb-store.ts:83-89`) parses the record but not the entry.
- `ReviewLogEntrySchema` rejects `at: NaN` (spike), but `at` is a bare `z.number()` (`schema.ts:47`), so `1e20` passes it, and formatting that throws the same `RangeError` (spike).
- The contract test "leaves nothing behind when saving a review fails" (`store.contract.ts:69-78`) forces the failure with a function as `at`. Once the entry is parsed before writing, it no longer reaches the transaction and only tests validation. The `replaceAll` test (`store.contract.ts:137-154`) still covers the abort in `writeAtomically`, but nothing would show that `saveReview` itself stays atomic. The old test stays unchanged.
- Spying on `IDBObjectStore.prototype.add` to throw makes `saveReview` reject and leave no record under `fake-indexeddb` (spike).

## Decisions

1. **All reads and the export drop damaged entries**, as records already do. The row stays in the database.
2. **Silent.** No home note: the existing one says "treated as new", which would be untrue of a log entry. Documented in `docs/agents/progress-and-marking.md`.
3. **`saveReview` parses the entry** before opening the transaction, so a bad entry rejects the whole review.
4. **`hasProgress` still counts raw rows**, unchanged from plan 44.
5. **`replaceAll` is unchanged**: its input comes from `parseExport`, which has already validated it.
6. **`countSkippedRecords` still counts records only** (follows from decision 2).
7. **No version bump**: the stored shape is unchanged.
8. **A timestamp outside 0 to `Date.UTC(9999, 0, 1)` is damaged.** The bound is in `ReviewLogEntrySchema`, so it applies to reads, writes, export and import.

## Cycles (one commit each, suite green at every commit)

1. **Reads skip damaged entries.** Red: in `store.test.ts`, save one valid review, then add raw rows with `openDB(name, 1)`: one with `at: 'yesterday'`, one without `key`. `listReviewLog` returns only the valid entry. Implement a `validEntries` helper beside `validRecords`, using `ReviewLogEntrySchema.safeParse`. Files: `idb-store.ts`, `store.test.ts`.
2. **Export skips them.** Red: same stored rows; `exportData` holds only the valid entry and `parseExport(JSON.stringify(data)).ok` is true. Use the helper in `exportData`. Files: `idb-store.ts`, `store.test.ts`.
3. **Bound `at`.** Red: in `store.test.ts`, add stored rows with `at: 1e20` and `at: -1`; `listReviewLog` leaves them out. Change `ReviewLogEntrySchema.at` to `z.number().min(0).max(Date.UTC(9999, 0, 1))`. Files: `schema.ts`, `store.test.ts`.
4. **Abort guard for `saveReview`** (guard, passes at once). In `store.test.ts`, make `IDBObjectStore.prototype.add` throw, call `saveReview` with a valid record and entry, expect the rejection and no record; restore the spy in a `finally`. Check it fails with the `tx.abort()` call removed from `writeAtomically`, then restore. Files: `store.test.ts`.
5. **`saveReview` validates the entry.** Red: contract test in `store.contract.ts`: an entry with `grade: 'perfect'` (cast `as never`) rejects, and neither record nor log entry is stored. Parse with `ReviewLogEntrySchema.parse` next to the record parse. Files: `idb-store.ts`, `store.contract.ts`.
6. **Docs** (TDD-exempt). In `docs/agents/progress-and-marking.md`, replace "Review log entries are not checked this way." with: review log entries that fail `ReviewLogEntrySchema` are likewise left out of reads and the export, without a note, so they are lost from a backup. Remove todo item 9. Files: `docs/agents/progress-and-marking.md`, `docs/todo.md`.

## Tests touched by user-visible text

None: no user-visible string changes.

## Deviations
