# Plan 61: Prepare for the first export format change

Branch `plan-61-export-migrations`.

## Problem

R8 in `docs/todo.md`: nothing makes a version bump keep old backups importable.

- `parseExport` defaults to no migrations (`src/lib/progress/export.ts:28`), and Settings, its only app caller, passes none (`src/routes/settings/+page.svelte:71`). A file older than `CURRENT_SCHEMA_VERSION` with no step is left as it is (`export.ts:22`) and then fails the version literal (`src/lib/progress/schema.ts:60`).
- The current version is 1 (`schema.ts:56`), so no step exists yet and no backup is affected today.
- The migration loop is tested with a made-up version 0 and steps passed in by the test (`src/lib/progress/export.test.ts:14-42`). A bump would fail tests that write `schemaVersion: 1` (`export.test.ts:6-12`), but updating them would pass with no step: no test requires one.
- A schedule is checked only as JSON on import (`schema.ts:28`). One that a step leaves in the wrong shape is accepted, and the card then counts as new (`parseSchedule` in `src/lib/scheduling/schedule.ts`).

## Decisions

1. **A frozen sample backup per version** (user), each imported through the shared list. A check that the list merely has an entry would pass a broken step.
2. **A file from a newer version keeps today's error** (user). It is already rejected and the data is unchanged.
3. **The list is `MIGRATIONS` in `export.ts`**, the default of `parseExport`. `AGENTS.md:28` already puts the steps in that file. The parameter stays, because the existing tests pass their own steps.
4. **Samples are JSON files, `src/lib/progress/export-samples/v<n>.json`.** A file is not changed once its version ships: it stands for backups people already have.
5. **The sample test checks what a learner would miss:** the level; each record's key, `suspended` flag and schedule (`null` if empty, else the parsed `dueAt`, `reps` and `stability`); and the exact review log. Every sample holds the same learner data in its version's format, and all are checked against one expectation. A step that changes one of these on purpose updates it.
6. **The sample rule is not repeated in `docs/agents/progress-and-marking.md`.** `AGENTS.md:28` applies everywhere, so a second copy would only drift.

## Cycles (one commit each, suite green at every commit)

1. **One shared list.** Test, in `export.test.ts`: with a step added to `MIGRATIONS[0]`, `parseExport` with no second argument accepts the version 0 file; the step is deleted in a `finally`. Red, as `MIGRATIONS` does not exist. Change: in `export.ts`, export `MIGRATIONS: Migrations = {}` and make it the default. Settings needs no change. Files: `export.ts`, `export.test.ts`.
2. **Pin version 1 backups** (guard: it describes current behaviour). Add `export-samples/v1.json`: level `B1`; a reviewed card and a reviewed point; a suspended card with an empty schedule; review log entries for the reviewed two. The two schedules are generated once with `createScheduler`, `grade` and `serialiseSchedule` in a throwaway script, so they are what a real backup holds, and the file is formatted with Prettier before it is committed. Test, in `export.test.ts`, for each version from 1 to `CURRENT_SCHEMA_VERSION`: the sample `v<n>.json`, read with `readFileSync` from `import.meta.dirname`, says `schemaVersion: n`; `parseExport` accepts it; and its contents match the shared expectation of Decision 5, with literal values. A non-empty schedule that `parseSchedule` cannot read fails the test.

   Before committing, show it can fail, restoring each time: set `CURRENT_SCHEMA_VERSION` to 2 and see version 1 rejected and `v2.json` missing; remove `stability` from one schedule in the sample; replace one reviewed schedule with `{}`. Files: the sample, `export.test.ts`.
3. **Docs.**
   - `AGENTS.md:28`: the step goes in `MIGRATIONS` in `export.ts`, and a bump adds a sample for the new version under `src/lib/progress/export-samples/`, leaving the older ones unchanged.
   - `docs/todo.md`: remove R8.

   Then run `npm run verify`.

## Tests touched by user-visible text

None. No string changes.

## Deviations
