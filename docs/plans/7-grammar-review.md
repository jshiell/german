# Plan 7: Grammar review (module 6 of plan 1)

Implements module 6 of `docs/plans/1-german-review-site.md`: a grammar-point browser by level, an explanation page per point, multiple-choice and typed gap exercises with instant feedback, and scheduling per point (right → Good, wrong → Again) with a different sentence on each review. Files: `src/routes/grammar/*`, `src/lib/grammar/*`, plus the shared scheduling code it reuses from plan 6.

## Problem

Plan 1 module 6 lists the failing tests in order: scheduling per point rotates to a different sentence; a wrong answer re-queues the point sooner than a right one; multiple-choice marking; typed-gap marking through `src/lib/marking`; the explanation page renders.

Step 1 findings:

- Content already models it: `GrammarItemSchema`, a union of `typed` and `choice` (with `distractors`), each with `sentence` (exactly one `___`), `translation`, `accepted`; and `GrammarPointSchema` (`id, level, title, explanation, reviewed, items`) (`src/lib/content/schema.ts:34-65`). A point has no `key` field. `content/a1/grammar/sein-present.json` is an unreviewed seed (two typed items, one choice). `e2e/content/a1/grammar/e2e-sein.json` has one typed item and is reviewed.
- Progress already models it: `recordKey({kind:'point', itemId})` gives `point:<id>`, and a point record must have no `direction` (`src/lib/progress/schema.ts:8-38`). No IndexedDB or `schemaVersion` change is needed.
- Marking exists: `mark(answer, accepted)` for typed gaps and `markChoice(chosen, accepted)` for choices (`src/lib/marking/mark.ts`).
- The scheduler wrapper exists: `grade(scheduler, schedule | null, gradeName, now)`, `parseSchedule`, `serialiseSchedule` (`src/lib/scheduling/*`). A new card graded Good is due in 10 minutes (`scheduler.test.ts:21-28`).
- Plan 6 code is card-specific where this module needs it generic:
  - `Session` is typed on `FlashCard` (`src/lib/flashcards/session.ts:9-24`), and the study page holds `$state<Session | null>` (`study/+page.svelte:24`).
  - `session.ts:37` puts a graded item back at the end when it is due within 20 minutes, so a new point needs two Goods (or one Easy) to leave the session.
  - `buildQueue` hard-codes `NEW_CARDS_PER_DAY`, the `card:` prefix and `FlashCard` (`src/lib/flashcards/queue.ts`).
  - `reviewCard` builds a card record and returns only `{ dueAt }` (`src/lib/flashcards/review.ts:50`).
  - `ruleText` lives in `flashcards/` (its test imports it at `rule-text.test.ts:3`).
  - The summary markup would be duplicated; `session.ts:14` already exports an interface named `SessionSummary`.
- Content loads in sorted file order (`src/lib/content/load.ts:15-19`), so `e2e-haben` precedes `e2e-sein` in the level queue.
- No grammar route, `src/lib/grammar`, or grammar e2e exists. `reviewed.ts` already drops unreviewed points and items from the build.
- `e2e/home.spec.ts:23` pins `getByRole('listitem')` to the four levels, so a home Grammar link goes outside the `<ul>`.
- No test pins the e2e grammar fixture's item count (grep over `e2e`, `scripts`, `src/lib/content/*.test.ts`); content unit tests use inline data.

Unverified assumptions:

- That `reps` increments by one on every `grade`, including Again and a lapse on a Review-state card. Cycle 5 pins it with a characterisation test before rotation depends on it.
- That SvelteKit 3 matches a static segment (`/grammar/practice`) before `[point]`. Cycle 17 pins it.
- That content load order stays sorted by file name (so `e2e-haben` before `e2e-sein`). Cycle 17 asserts the order; if it differs, the test changes, not the design.

## Decisions

1. **Session scope (user-approved):** a level queue at `/grammar/practice` (due points, then new ones) and a per-point practice at `/grammar/[point]/practice`. `/grammar` lists the stored level's points; `/grammar/[point]` is the explanation page.
2. **Rotation (user-approved):** the item shown is `items[reps mod items.length]`, with `reps` read from the stored schedule (0 when new). No stored field is added. A wrong answer is Again, so `reps` still increments and the next showing is a different sentence when the point has two or more items. If Cycle 5 shows `reps` does not behave as assumed, stop and ask the user; do not switch to another counter.
3. **New-point limit (user-approved):** `NEW_POINTS_PER_DAY = 5`, counted from `point:` log keys by earliest entry today. The card allowance is unchanged and the two do not share a count. Per-point practice of a new point uses up that day's allowance (its log entry is a `point:` key).
4. **Choice option order (user-approved):** options are the first accepted answer followed by the distractors, rotated left by `reps mod options.length`. Deterministic, no RNG. Only `accepted[0]` is offered as an option; the other accepted variants are not shown.
5. **Grading:** right (`correct` or `accepted-with-note`) is Good, wrong is Again, as plan 1 Decision 8. No self-grade for grammar.
6. **Marking:** a typed item uses `mark(answer, item.accepted)`; a choice item uses `markChoice(chosen, item.accepted)`. A choice is checked on click (no Check button); a typed item has an input and a Check button.
7. **Feedback:** after checking, show Correct or "Wrong. Expected X", the sentence with the gap filled with the **expected** answer (`result.expected`, never the learner's wrong answer), the translation, and the point's `explanation`; for accepted-with-note, also the rule text. A Next button advances. The review is saved when the answer is checked.
8. **Shared code, no duplication, no test edits:**
   - `Session` becomes generic over `{ key: string }` in place in `flashcards/session.ts`; the study page types it `Session<FlashCard>`. No file move.
   - The queue builder moves to `src/lib/scheduling/queue.ts` taking `{ entries, keyPrefix, limit, … }`, where an entry carries its `key`; `flashcards/queue.ts` keeps `buildQueue` and `NEW_CARDS_PER_DAY` as a thin caller.
   - `reviewCard` delegates to `reviewItem` in `src/lib/scheduling/review.ts`. Signature: `reviewItem({ scheduler, store, key, makeRecord, grade, now })`, where `makeRecord(schedule, now)` builds the `ProgressRecord`, so a point record omits `direction`. It returns `{ dueAt, reps }`; `reviewCard` ignores `reps`.
   - `ruleText` and its test move to `src/lib/marking/` (an accepted test move: only the import path and location change).
   - The summary markup becomes `src/lib/SessionDone.svelte` (not `SessionSummary`, which clashes with the type).
9. **Point entries:** a point has no `key`, so `pointEntry(point)` returns `{ key: pointKey(point), point }`, and the point queue and session hold entries.
10. **Fresh `reps` in the page:** `reviewPoint` returns `{ dueAt, reps }`. The practice page keeps the latest `reps` per key from that return (initial `reps` from the stored schedule), and picks the item and option rotation from it.
11. **Per-point practice:** always includes the point once, even when not due, and still schedules the review. The level queue applies due-then-new with the new-point limit. Points have no suspend in v1.
12. **Unknown point id:** `[point]/+layout.ts` throws `error(404)` when no point in `virtual:content` has that id; no `released` filter (as plan 6).
13. **Level source:** `/grammar` and `/grammar/practice` read the level with `store.getLevel()` in `onMount`; with no level they link to Settings.
14. **E2e fixtures** (Cycle 1, before any UI):
    - `e2e/content/a1/grammar/e2e-sein.json` gains a second item, a choice: id `e2e-sein-du`, sentence "Du ___ mein Freund.", translation "You are my friend.", `accepted: ["bist"]`, `distractors: ["bin", "ist", "seid"]`, `reviewed: true`.
    - New `e2e/content/a1/grammar/e2e-haben.json`: id `e2e-haben`, title "haben in the present tense", explanation "haben: ich habe, du hast.", one typed item `e2e-haben-ich`, "Ich ___ Hunger.", translation "I am hungry.", `accepted: ["habe"]`.
15. **Reserved id:** a point with id `practice` would be shadowed by `/grammar/practice`. Documented in `AGENTS.md`; no validator change (out of scope).
16. **Home link:** Grammar link outside the `<ul>`, `resolve('/grammar')`.
17. **Time:** pure functions take `now`; pages use `systemClock`.
18. **Tests compare `dueAt`, `state` and `reps`, not whole schedules** (random `cardId`).

## Cycles (one commit each, suite green at every commit)

Run `npm run format`, then `npm run lint && npm run check && npm test` before every commit; from Cycle 1 also `npm run verify`. Async and e2e tests are rerun 10× (Cycle 20). Cycles marked **guard** are covered by existing tests or are characterisation tests that are green on arrival; guard refactors leave existing tests unchanged.

1. **Fixtures (guard).**
   - No test change; `npm run validate-content` and the existing e2e suite stay green.
   - Change: Decision 14's two fixture changes.
   - Files: `e2e/content/a1/grammar/e2e-sein.json`, `e2e/content/a1/grammar/e2e-haben.json`.

2. **Generic session (guard).**
   - `session.test.ts` passes unchanged. Make `Session<T extends { key: string }>` and its functions generic in place (function names unchanged); type the study page `Session<FlashCard>`.
   - Files: `src/lib/flashcards/session.ts`, `study/+page.svelte`.

3. **Generic queue (guard).**
   - `queue.test.ts` passes unchanged. Extract the builder to `src/lib/scheduling/queue.ts`; `flashcards/queue.ts` calls it with `NEW_CARDS_PER_DAY` and `card:`.
   - Files: `src/lib/scheduling/queue.ts`, `src/lib/flashcards/queue.ts`.

4. **Generic review (guard) and rule-text move.** Two commits.
   - 4a: `review.test.ts` passes unchanged. Extract `reviewItem` (Decision 8) returning `{ dueAt, reps }`; `reviewCard` delegates. Files: `src/lib/scheduling/review.ts`, `src/lib/flashcards/review.ts`.
   - 4b: move `ruleText` and `rule-text.test.ts` to `src/lib/marking/` (accepted test move); update the study page import. Files: `src/lib/marking/rule-text.ts` (+ test), study page.

5. **`reps` counts reviews (guard, characterisation).**
   - Test (`scheduler.test.ts`, one table): `reps` is 0 before any grade, 1 after Good, 2 after Good then Good, 2 after Again then Good, and increments by one for Again on a Review-state card (a lapse).
   - Change: none. If it fails, stop and ask the user (Decision 2).
   - Files: `src/lib/scheduling/scheduler.test.ts`.

6. **Point helpers (red).**
   - Test (`src/lib/grammar/points.test.ts`): `pointsForLevel(content, 'A1')` lists that level's points; `findPoint(content, id)` finds one or returns `undefined`; `itemFor(point, reps)` is `items[reps mod n]` (reps 0..3 with three items; a one-item point always returns it); `pointKey(point)` is `point:<id>`; `pointEntry(point)` is `{ key, point }`.
   - Files: `src/lib/grammar/points.ts`, `points.test.ts`.

7. **Choice options (red).**
   - Test (`options.test.ts`): `choiceOptions(item, reps)` contains `accepted[0]` once and every distractor once; for `[bist, bin, ist, seid]`, reps 0..3 give left rotations by 0..3; reps 4 returns the original order.
   - Files: `src/lib/grammar/options.ts`, `options.test.ts`.

8. **Marking a gap (red).**
   - Test (`gap.test.ts`, table): typed `bin` for `["bin"]` is correct; `Bin` is wrong; `Tuer` for `["Tür"]` is accepted-with-note with the rule; a choice of an accepted answer is correct, of a distractor is wrong with the expected answer; `gapGrade` is Good for correct and accepted-with-note and Again for wrong; `fillGap(item, expected)` replaces `___` with `expected`.
   - Files: `src/lib/grammar/gap.ts`, `gap.test.ts`.

9. **Point queue (red for the limit and prefix; rest guard).**
   - Test (`src/lib/grammar/queue.test.ts`): with 7 new points 5 are queued (red); points first reviewed today reduce the allowance; `card:` log keys do not count (red: prefix). Due-before-new and unparseable-schedule-is-new are guards already covered by the generic queue.
   - Change: `NEW_POINTS_PER_DAY = 5`, `buildPointQueue` over `scheduling/queue.ts` with `point:`.
   - Files: `src/lib/grammar/queue.ts`, `queue.test.ts`.

10. **Persist a point review (red).**
    - Test (`review.test.ts`, fake-indexeddb, unique db name): `reviewPoint({ scheduler, store, point, grade, now })` writes a record with `kind: 'point'`, key `point:<id>`, no `direction`, a parseable schedule and one log entry, and returns `{ dueAt, reps }` with `reps` 1 after the first review and 2 after the second. Guard: Again's `dueAt` is sooner than Good's at the same `now` (already pinned in `scheduler.test.ts:15-19`, repeated here on the stored record). Guard: `itemFor(point, reps)` using the returned `reps` gives the second then the third item of a three-item point.
    - Files: `src/lib/grammar/review.ts`, `review.test.ts`.

11. **Grammar browser (e2e red).**
    - Test (`e2e/grammar.spec.ts`): with level A1 set through Settings, `/grammar` lists "haben in the present tense" and "sein in the present tense"; clicking sein opens `/grammar/e2e-sein`. With no level, a link to Settings. Also a link "Practise due" to `/grammar/practice`.
    - Change: `src/routes/grammar/+page.svelte` (`onMount` level), placeholder `[point]/+page.svelte`.
    - Files: routes, `e2e/grammar.spec.ts`.

12. **Explanation page and 404 (e2e red).**
    - Test: `/grammar/e2e-sein` shows the title, the explanation text and a "Practise this point" link; `/grammar/zz-nope` shows "Page not found".
    - Change: `[point]/+layout.ts` (`findPoint`, `error(404)`), explanation page, placeholder `[point]/practice/+page.svelte` (replaced in Cycle 15).
    - Files: `src/routes/grammar/[point]/*`, `e2e/grammar.spec.ts`.

13. **Home link (e2e red).**
    - Test (`e2e/home.spec.ts`): a Grammar link goes to `/grammar`. The four-item `<ul>` assertion is the guard.
    - Change: link outside the `<ul>`.
    - Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

14. **Shared done component (guard).**
    - Existing e2e summary tests pass unchanged. Move the study page's summary and "Nothing to study" markup to `src/lib/SessionDone.svelte` (props: summary, empty text).
    - Files: component, `study/+page.svelte`.

15. **Practise one point: typed item (e2e red).**
    - Test: `/grammar/e2e-haben/practice` shows "Ich ___ Hunger." and a text input; typing `habe` and Check shows "Correct", "Ich habe Hunger.", "I am hungry." and the explanation. For `e2e-sein`: first sentence "Ich ___ müde."; correct `bin`; Next shows "Du ___ mein Freund." (rotation by the returned `reps`). Persistence is proved in Cycles 17 and 18.
    - Change: practice component under `src/lib/grammar/`, used by `[point]/practice/+page.svelte`; scheduler and store in `onMount`; `reviewPoint`; `markGap`; per-key `reps` from the returned value.
    - Files: practice component and page, `e2e/grammar.spec.ts`.

16. **Choice item and wrong answers (e2e red).**
    - Test: on `e2e-sein` after the typed item, options appear as buttons in the rotated order `bin, ist, seid, bist` (reps 1); choosing `bin` shows "Wrong. Expected bist", "Du bist mein Freund." and the explanation; a wrong typed answer on the first item (`bist` for "Ich ___ müde.") shows "Wrong. Expected bin" and Next repeats the point with the choice item.
    - Change: choice rendering with `choiceOptions`, click-to-check.
    - Files: practice component, `e2e/grammar.spec.ts`.

17. **Level queue and summary (e2e red).**
    - Test: with no level, `/grammar/practice` links to Settings. With level A1, `/grammar/practice` shows its own heading (proving the static route beats `[point]`) and the order haben (typed, right), sein (typed, right), haben (typed, right, graduates), sein (choice `bist`, right, graduates), then summary "4 reviewed"; after reload "Nothing to practise".
    - Change: level queue page with `buildPointQueue`, `Session`, `SessionDone`; "Nothing to practise" empty text.
    - Files: `src/routes/grammar/practice/+page.svelte`, `e2e/grammar.spec.ts`.

18. **Partial persistence (guard unless Cycle 17 covers it).**
    - Test: answer only `e2e-haben` right twice via its per-point practice, then `/grammar/practice` queues only `e2e-sein`.
    - Files: `e2e/grammar.spec.ts`.

19. **Docs.**
    - `AGENTS.md` Grammar section: point keys, rotation by `reps`, option rotation, `NEW_POINTS_PER_DAY`, routes, reserved id `practice`, the shared `scheduling/` modules, `reviewItem` returning `reps`.
    - Files: `AGENTS.md`.

20. **Determinism rerun (guard).** Run the grammar e2e file and the async unit tests 10×; fix any flake in its own commit.

21. **Final verify (guard).** `npm run verify` exits 0; record results.

## Tests touched by user-visible text

- `e2e/home.spec.ts`: the four-level `<ul>` and the existing links; the Grammar link must not change them (Cycle 13).
- `e2e/deep-link.spec.ts`: "Page not found" at `/nope/a1-food`; unaffected.
- `e2e/flashcards.spec.ts`: summary strings ("N reviewed", "Nothing to study", the grade-counts line) move into `SessionDone.svelte` (Cycle 14); the text stays.
- `e2e/settings.spec.ts`: used to set the level; unchanged.
- `src/lib/content/seed.test.ts`: needs at least one A1 grammar point with items; content under `content/` is unchanged.
- Unit tests refactored in Cycles 2-4 (`session.test.ts`, `queue.test.ts`, `review.test.ts`) pass unchanged; `rule-text.test.ts` moves with its module (import path only).

## Deviations

- Cycle 1 (6414d1b): `src/lib/content/vite-plugin.test.ts:37` pins the e2e fixture's grammar point count (1). The Problem section's grep missed it (wrong claim: "no test pins the e2e grammar fixture's item count"). The count is now 2 for the new `e2e-haben` point; the test edit is part of the fixture commit.
- Cycle 4a (faff5d0): `makeRecord` takes the record fields (`suspended`, `schedule`, `updatedAt`) rather than `(schedule, now)`, because `reviewItem` must keep the existing record's `suspended` flag. The returned `reps` has no test until Cycle 10 (`reviewPoint`).
- Cycle 11 (c32bcda): a placeholder `src/routes/grammar/practice/+page.svelte` lands here, not in Cycle 17, because `resolve('/grammar/practice')` in the browser page fails `svelte-check` until the route exists. Cycle 17 replaces it.
- Cycle 8 (ae06736): `gapGrade` is `autoGrade` re-exported from `flashcards/typed.ts`, not a new function.
- Cycle 12 (e08870f): a placeholder `[point]/practice/+page.svelte` landed so `resolve('/grammar/[point]/practice')` type-checks; Cycle 15 replaced it.
- Cycle 15 (433b76a): the practice component takes a `queueFor` prop so Cycles 15 and 17 share it; the no-level check lives in the `/grammar/practice` page.
- Cycle 16 (3ff7651): the first version re-read the derived item after the save, so a wrong answer showed the next sentence; fixed by capturing the answered item before the save, in the same commit.
- Cycle 3 (2f6547b): the keyed queue parameter is named `newPerDay`, not `limit`.
- Cycles 20 and 21: no commit. Grammar, scheduling and flashcards unit tests passed 10 times in a row (101 each); the full e2e suite passed 10 times over (390); `npm run verify` exited 0.
