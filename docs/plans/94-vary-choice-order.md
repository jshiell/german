# Plan 94: Vary where the right choice starts

## Problem

To-do item 51 (`docs/todo.md:11`): "The first showing of a choice question is predictable." An offset made from the item's id would vary it.

What the code does today:

- `choiceOptions` lists the first accepted answer and then the distractors, rotated left by `shift` (`src/lib/grammar/options.ts:9-13`).
- The shift is the sentence's place in its point plus the times the point has been gone through (`src/lib/grammar/points.ts:27-30`). On a point's first review it is 0, so a choice question there offers the right answer first. On the second it is 1, so the right answer is last.
- In the content today, 41 of the 88 points open with a choice question and 35 have one second. There are 225 reviewed choice items (317 with drafts), with 3, 4 or 5 options.
- `GapExercise.svelte:142` is the only caller, so grammar practice, review and weak spots all follow it.

## Decisions

1. **What varies the order?** A number made from the item's id, added to the shift. It is the same on every device and every render, so the options never move under the learner, and each sentence still puts its right answer in every position in turn. This replaces plan 81's decision not to vary the first showing (`docs/plans/81-move-the-right-choice.md:38-45`); its cost, two e2e specs and a less obvious order in tests, is accepted here.
   - Not taken: a random shuffle per showing. Unpredictable, but it needs state to stay still across renders, makes e2e order random, and loses the promise that the right answer moves each time a sentence comes round (`docs/agents/study.md:24`).
2. **Where does it live?** In `choiceOptions`, which already has the item. `optionShift` keeps its meaning (how far reviews have moved the order).
   - Not taken: inside `optionShift`, which would have to look the item up again and would change the literal list in `points.test.ts`.
3. **Which number?** The usual string hash, `(hash * 31 + charCode) >>> 0` over the id. On the current content it spreads first showings about evenly: over the 38 points that open with a four-option question, the right answer is in positions 1 to 4 for 9, 8, 11 and 10 of them.
   - Not taken: the sum of the character codes. Simpler, but less even (10, 5, 10, 13).
4. **Rotation or reorder?** Rotation, as now: the options keep their cyclic order, and only the starting place differs between items.
5. **Scope.** Grammar choice gaps only. The gender drill's der, die, das buttons stay put, and word-order items are not choices.
6. **Stored data.** None changes: no version bump, no migration. Someone part way through sees a different order from before, once.
7. **Accepted:** a given item's first order is still the same for everyone. It no longer follows from the question being new, which is the complaint. Also accepted: two choice questions in a point's first round can now have the right answer in the same place.

## Cycles (one commit each, suite green at every commit)

1. **Start each item at its own place.**
   - Red (`src/lib/grammar/options.test.ts`): items that differ only in id put the right answer, at shift 0, at position 3 for `a`, 2 for `b`, 1 for `c`, 0 for `d`, 3 for `ab` and 1 for `ba` (positions counted from 0). The last two tell the hash from a character sum, which puts both at 1.
   - Change: `src/lib/grammar/options.ts` adds the id's number to `shift`; update its doc comment, and that of `optionShift` (`src/lib/grammar/points.ts:23-26`), which now gives only how far reviews have moved the options.
   - Same commit, the tests that pin the old order:
     - `options.test.ts:7-31`: give the shared item the id `d`, whose number adds nothing to four options, so the rotation table stands as written.
     - `e2e/grammar.spec.ts:141`: `['seid', 'bist', 'bin', 'ist']`.
     - `e2e/grammar.spec.ts:149-162`: seed `scheduledSein(5)`, not 3, and expect `['bin', 'ist', 'seid', 'bist']`. At 3 the new order equals the unrotated source, so the test would pass with no rotation.
     - `e2e/keyboard.spec.ts:49`: `['seid', 'bist', 'bin', 'ist']`. The test Tabs through all four and presses Enter on the last expecting "Correct" (`:59-67`). Before that Enter, for index 2 then 1: press Shift+Tab and expect `options.nth(index)` to be focused.
   - Docs: `docs/agents/study.md:24` (the order also depends on the item's id, set in `grammar/options.ts`); remove item 51 and its now empty "Bugs" heading from `docs/todo.md`.
   - Guard, unchanged: `points.test.ts:113-115` still puts each right answer in every position.

## Tests touched by user-visible text

The option order is pinned by `src/lib/grammar/options.test.ts`, `e2e/grammar.spec.ts:141` and `:156-161`, and `e2e/keyboard.spec.ts:49` with the Enter at `:65`. Other specs choose options by name or only count them.

## Deviations
