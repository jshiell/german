# Plan 16: Explicit content order

Prerequisite of `docs/plans/17-complete-a1-content.md`, which adds 25 decks and 12 points to A1. Code, one content edit (`content/levels.json`) and a docs amendment to plan 17. Lands after plan 15, which also edits `validate.ts` and `schema.ts`; line numbers below are from before plan 15.

## Problem

- Order is file-path order. `loadContentDir` sorts names (`src/lib/content/load.ts:15-19`) and `validateContent` pushes decks and points in that order (`src/lib/content/validate.ts:37-50`). Nothing else reorders: `decksForLevel` and `pointsForLevel` filter by level (`src/lib/flashcards/decks.ts:13`, `src/lib/grammar/points.ts:9`) and `selectReviewed` maps and filters (`src/lib/content/reviewed.ts`).
- Three things depend on that order. New grammar points are taken "in content order" (`buildPointQueue`, `src/lib/grammar/queue.ts:17`, and AGENTS.md "Grammar"). The home "Study N cards" link goes to the first deck with a non-empty queue (`studyCounts`, `src/lib/stats/due.ts:44-50`), and deck order also decides which new cards fill the daily allowance (`due.ts:53`). The deck and point lists render that order unchanged (`src/routes/flashcards/+page.svelte:19,43`, `src/routes/grammar/+page.svelte:19,44`; reviewer checked). With plan 17's content, alphabetical order puts `accusative` and `modal-koennen` before `sein-present`, and `animals` before `greetings`.
- `levels.json` is `{ "released": [...] }` with a strict schema (`src/lib/content/schema.ts:67`), parsed in `validate.ts:19-23`. The file is required (`load.ts:31-33`). Tests that write it: `load.test.ts:34,57`, `validate.test.ts:92-109,143`. `e2e/content/levels.json` is `{ "released": [] }`; `content/levels.json` is `{ "released": ["A1"] }` today.
- Current A1 content: decks `family`, `food`, `greetings`, `numbers`; points `haben-present`, `regular-verbs-present`, `sein-present`. No test pins deck or point order of the real tree: `seed.test.ts` checks validity and that A1 has a deck and a point; `vite-plugin.test.ts` pins e2e content counts, not order.
- Zod 4: `z.record(LevelSchema, ...)` with an enum key is exhaustive and would demand every level; `z.partialRecord` accepts a subset and rejects an unknown key. Verified against the installed `zod` with a node one-liner.
- Plan 17 as committed rewrites `levels.json` as exactly `{ "released": [] }` (cycle 1) and `{ "released": ["A1"] }` (cycle 9), which would delete `order` and break cycle 7's test. Cycle 8 below amends it.
- Only `load.test.ts` writes temp content trees (`tempDir`, `load.test.ts:10-19`).

## Decisions

1. **The order lives in `levels.json`** (user's answer): an optional `order` keyed by level, `{ "released": [...], "order": { "A1": { "decks": ["greetings", ...], "points": ["sein-present", ...] } } }`. Schema: `order: z.partialRecord(LevelSchema, z.strictObject({ decks: z.array(id).optional(), points: z.array(id).optional() })).optional()`. Keys are `Level` values like `released`; `decks` holds topics, `points` holds point ids.
2. **Unlisted decks and points are appended in path order** (user's answer), so existing trees and `e2e/content` need no change.
3. **Validation errors, reported against `levels.json`:** a listed topic or id with no matching input file (`order.A1.decks.2`), and a name listed twice (error on the later one). "No matching file" checks the input paths, `<level lowercased>/words/<topic>.json` or `/grammar/<id>.json`, not the parsed files, so a deck that already has its own error (schema, level or topic mismatch, duplicate id) does not also get an order error.
4. **The order is applied in `validateContent`** after the duplicate-id loop, as a stable sort of `content.decks` and `content.grammar` by rank within the level (listed position, unlisted last, so ties keep path order). The result is never built from the list, so a repeated name cannot put a deck in twice. `Content` gains no field.
5. **Real content:** `content/levels.json` gets `decks: ["greetings", "numbers", "family", "food"]` and `points: ["sein-present", "haben-present", "regular-verbs-present"]` (user's answer to the proposed order).
6. **A seed test, not a validator rule, guards completeness** (user's answer): every A1 deck topic and point id in `content/` appears in `order.A1`. It reads `content/levels.json` itself. Unlisted items stay legal in general. Plan 17 must keep the test green by listing each new file in its own commit.
7. **Out of scope:** a validator rule that every file is listed, UI to reorder.
8. **Every code cycle runs `npm test` and `npm run lint` before committing**; cycle 7 also runs `npm run format`; cycle 9 runs `npm run verify`.

## Cycles (one commit each, suite green at every commit)

1. **Deck order.** Failing test in `validate.test.ts`: with `order: { A1: { decks: ['numbers', 'food'] } }` and decks `food`, `numbers`, `family` supplied in that path order, `content.decks` topics are `numbers`, `food`, `family`. Change: the `order` schema and the stable sort in `validateContent`. Existing tests guard the no-`order` case. Files: `schema.ts`, `validate.ts`, `validate.test.ts`.
2. **Strict order shape.** Tests: an unknown level key gives an error at `levels.json` path `order.C1`; an unknown inner key gives one at `order.A1`. Guard if cycle 1's `partialRecord` and `strictObject` already reject both; written as one test each, in the style of `rejects an unknown released level` (`validate.test.ts:105-110`). Files: `validate.test.ts`.
3. **Point order.** Failing test: `points: ['sein-present', 'haben-present']` reorders `content.grammar`. Change: apply the same sort to points. Files: `validate.ts`, `validate.test.ts`.
4. **Listed name not found.** Failing tests: a deck `nope`, a point `nope`, and an A2 list naming an A1 deck each give one error at `order.<level>.<decks|points>.<i>`. Guards: a deck dropped for a duplicate id gives only the duplicate error; a listed deck with a schema error gives only its schema error. Change: check against input paths. Files: `validate.ts`, `validate.test.ts`.
5. **Name listed twice.** Failing test: `decks: ['food', 'food']` gives one error at `order.A1.decks.1`, and `content.decks` holds `food` once. Change: the duplicate check. Files: `validate.ts`, `validate.test.ts`.
6. **Build keeps the order (guard).** Test in `load.test.ts`: a temp tree with `levels.json` carrying `order`, two reviewed decks and one unreviewed listed deck; `contentFor('build', loadContentDir(dir))` keeps the reviewed decks in list order. Passes after cycle 1. It also covers that `levels.json` is loaded after every `a1/...` file (path sort) yet the order still applies. Files: `load.test.ts`.
7. **Real content order.** Failing test first in `seed.test.ts`: every A1 deck topic and point id of `content/` appears in `order.A1` (red today: no `order`). Then set `content/levels.json` as in Decision 5, run `npm run format`, then `npm run validate-content`. Files: `src/lib/content/seed.test.ts`, `content/levels.json`.
8. **Amend plan 17 (docs only).** In `17-complete-a1-content.md`: cycles 1 and 9 change only `released` and keep `order`; Decision 15 becomes "each deck and point cycle appends its id to `order.A1.decks` or `order.A1.points` in the same commit, which the seed test from plan 16 enforces"; add that test to its "Tests touched" section and drop "unverified until plan 16 exists". Files: `docs/plans/17-complete-a1-content.md`.
9. **AGENTS.md (docs, guard).** Content section: `levels.json` is `released` plus optional `order`, unlisted items are appended, the two errors, where the order is applied, the seed test. Run `npm run verify`. Files: `AGENTS.md`.

## Tests touched by user-visible text

None. Existing `levels.json` writers in `load.test.ts` and `validate.test.ts` omit `order` and stay valid. Error wording is new. No e2e spec or `vite-plugin.test.ts` mentions `levels.json` (grep), and the `e2e/content` fixture is unchanged.

## Deviations

- Cycle 2 (`Pin the strict order shape`, c54e055): Zod reports an unknown level key at path `order`, not `order.C1` (verified by running the test). The test pins `order`; the key is still rejected.
