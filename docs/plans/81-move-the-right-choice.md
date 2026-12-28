# Plan 81: Move the right choice between positions

Line numbers are from `9c73afd`. Item 16 of `docs/todo.md`.

## Problem

**Some choice questions always show the right option in the same place.** The sentence is
`items[reps % n]` for a point of `n` items (`src/lib/grammar/points.ts:19-21`), and the `m`
options are rotated by `reps % m` (`src/lib/grammar/options.ts:9-13`), both from the one review
count (`src/lib/grammar/GapExercise.svelte:45`, `:133`). Item `i` is shown at `reps = i + k·n`, so
when `n` is a multiple of `m` its shift is always `i % m`. When `n` and `m` only share a factor,
it sees some positions and never others.

Counted over `content/` with a script on 2026-12-28, "stuck" meaning one position only:

| Shift | Reviewed choice items (225) | With drafts released (317) |
| ----- | --------------------------- | -------------------------- |
| `reps` (today) | 16 stuck, 21 more limited | 292 stuck, 3 more limited |
| `reps + floor(reps / n)` (the to-do item's) | 22 stuck, 166 more limited | 18 stuck, 2 more limited |
| `reps % n + floor(reps / n)` | none | none |

## Decisions

- **What should the options be shifted by?** `reps % n + floor(reps / n)`: the item's place in
  the point plus the number of times the point has been gone through. Each time an item comes
  round its shift is one more than before, so over `m` rounds the right answer takes all `m`
  positions, for every `n` and `m`. In the first round it equals `reps`, so nothing changes
  until a point has been gone through once. Replaces decision 4 of plan 7
  (`docs/plans/7-grammar-review.md:38`), rotation by `reps mod options.length`.
  - Not taken: `reps + floor(reps / n)`, as the to-do item proposes. It moves an item's shift by
    `n + 1` a round, so it sticks when `n + 1` is a multiple of `m` and is limited when they share
    a factor: 188 of the 225 reviewed items.
- **Where does the shift live?** A new `optionShift(point, reps)` in `src/lib/grammar/points.ts`,
  beside `itemFor`, which it has to agree with. `choiceOptions` still rotates by the number it is
  given, so its tests stand.
  - Not taken: passing the item count into `choiceOptions`. It splits the rule for which round an
    item is in across two files, and changes a passing test's calls.
- **Should the first showing of a question vary too?** No. An item's first showing still has the
  right answer at a position set by its place in the point, so a point that opens with a choice
  question offers the right answer first; 41 of the 88 points do. A new point's second sentence,
  at shift 1, has it last if it is a choice. That is not what item 16 reports, so it goes on the
  to-do list (cycle 3).
  - Not taken: adding an offset made from the item's id. First showings would vary, but it changes
    the order shown in the first round, which two e2e specs pin, and makes the order harder to
    predict in tests.
- **What happens to stored progress?** Nothing is stored or migrated. Points past their
  first round follow the new order from the next review. Releasing drafts changes `n`, so an
  option position may repeat then; harmless.

## Cycles (one commit each, suite green at every commit)

0. **Commit this plan.**

1. **The shift moves on each time an item comes round.**
   Test (red, `src/lib/grammar/points.test.ts`): for a three-item point, `optionShift` gives
   0, 1, 2, 1, 2, 3, 2 for reps 0 to 6. And over a whole point: for each `n` from 1 to 10 and each
   `m` from 2 to 5, following `itemFor`, `optionShift` and `choiceOptions` through `n·m` reviews,
   every item has had its right answer in all `m` positions. A local helper builds a point of `n`
   choice items with `m - 1` distinct distractors, and `itemFor`'s result is narrowed on
   `type === 'choice'` before `choiceOptions`; the existing helpers stay as they are.
   Change: export `optionShift` from `src/lib/grammar/points.ts`.

2. **A choice question uses it.**
   Test (red, `e2e/grammar.spec.ts`): import a point record with `importRecords`
   (`e2e/seed.ts:181`); open `/grammar/e2e-sein/practice`, which shows the point due or not; the
   sentence reads "Du ___ mein Freund." (so a failed import cannot pass for a wrong order) and the
   options read `ist`, `seid`, `bist`, `bin`. Today they read `seid`, `bist`, `bin`, `ist`. The
   record comes from a new helper in `e2e/seed.ts` that shares `scheduledBrot`'s schedule fields:
   `key` `point:e2e-sein`, `kind` `point`, `itemId` `e2e-sein`, no `direction`, `reps` 3.
   Change: `GapExercise.svelte` passes `optionShift(entry.point, reps)` to `choiceOptions`; the
   parameter and comment in `options.ts` say "shift", not "review count".

3. **Docs.** `docs/agents/study.md`: the options of a choice gap are rotated by `optionShift`, so
   that across saved reviews the right one has moved each time a sentence comes round; and in the
   weak-spot bullet, that a practice also starts with the same option order. `docs/todo.md`: remove
   item 16, drop it from the first line of "Suggested order", and add item 51: the first showing of
   a choice question is predictable (the figures from Decisions).

## Tests touched by user-visible text

No wording changes. The option order is pinned by `e2e/grammar.spec.ts` ("a choice gap offers
rotated options…", `:121`) and `e2e/keyboard.spec.ts:42` (both `bin`, `ist`, `seid`, `bist` at
`reps` 1, the same under the new shift), and by `src/lib/grammar/options.test.ts`; all stay as they
are.

## Deviations
