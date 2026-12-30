# Plan 96: Vary weak spots practice

## Problem

To-do item 58 (`docs/todo.md:60`): weak spots practice appears to present the same questions every time. Reproduce it, then decide whether to vary the sentence and order, or to let practice count.

**Reproduced** on 2026-12-30 with a throwaway spec, since deleted, on the built app with the fixture content: with `e2e-sein` as a weak spot, three visits in a row each started practice on "Ich ___ müde.".

Why:

- The list is sorted by misses, then latest miss, then content order (`src/lib/review/weak-spots.ts:46`), and the session takes it as it is (`src/routes/weak-spots/+page.svelte:17`).
- A point's sentence and option order come from its review count (`src/lib/grammar/points.ts:18-31`), which practice reads from the stored records (`src/routes/weak-spots/+page.svelte:25`).
- Practice saves nothing (`src/lib/review/weak-spots.ts:50-64`), so the count and the list are the same the next time. Plan 72 recorded this as a known limit (`docs/plans/72-weak-spots.md`, Decisions).

So every time, a point shows the same sentence first, and its others only after a miss in that practice. In a production build, which drops drafts (`src/lib/content/reviewed.ts:20-21`), 68 of the 88 points have 5 sentences, and the other 20 have 6 to 10.

## Decisions

1. **Vary, or let practice count?** Vary. Practice still writes nothing, as you chose for plan 72.
   - Not taken: letting practice count. It would change scheduling, the streak and the list itself, and a few minutes of repeating misses would move real reviews.
2. **What varies?** The sentence each point starts on (the option order moves with it) and the order of practice, fully shuffled. The list on the page keeps its order, most misses first. This replaces plan 72's "Order" decision for the session and its "Known limit".
   - Not taken: the sentence only. The same item would still come first every time.
   - Not taken: shuffling only items with equal misses. It keeps the worst first, but the same worst item opens every practice.
3. **Where does the variation come from?** A random draw, both when the page loads. They stay put for the visit.
   - Not taken: a stored practice counter. It would never repeat the last sentence, but adds stored data, with a database upgrade, an export version and sync handling.
   - Not taken: a number from the date. The same questions all day.
4. **How is it done?** The review count practice starts a point from is the stored one plus a drawn offset, so `itemFor` and `optionShift` need no change. The order is a sort by drawn numbers. Both are functions in `review/weak-spots.ts` that take `random` as an argument.
5. **Accepted costs:**
   - By chance a point can start as it did last time: about one in 5 for most points.
   - Practice no longer starts with the most missed item, so stopping early can miss it.
   - A card asks the same thing every time, so with one weak card and no points nothing changes. A point with one sentence still shows it.
6. **How do e2e tests stay fixed?** They replace `Math.random` with `page.addInitScript`. A constant 0 gives today's order and sentences.
7. **Stored data.** None changes.

## Cycles (one commit each, suite green at every commit)

1. **Start each point on a drawn sentence.**
   - Red (`src/lib/review/weak-spots.test.ts`): `practiceReps({ a: 2 }, ['a', 'b'], random)` gives `{ a: 2, b: 0 }` when `random` gives 0, and `{ a: 3, b: 2 }` when it gives `0.0000015` then `0.0000025`, so each key has its own draw.
   - Red (`e2e/weak-spots.spec.ts`): with `Math.random` giving `0.0000015` and `e2e-sein` seeded twice, practice starts on "Du ___ mein Freund.".
   - Change: `practiceReps` in `src/lib/review/weak-spots.ts` adds `Math.floor(random() * 1_000_000)` to each key's stored count. In `src/routes/weak-spots/+page.svelte`, `reps` becomes `$state` (`Record<string, number>`), set in `queueFor` from `practiceReps(storedReps(records), keys, Math.random)` for the listed keys. A load calls `queueFor` once here (`src/lib/study/study-session.svelte.ts:107-113`).
   - Same commit: a `fixRandom(page, value)` helper in `e2e/seed.ts`, used with 0 by the existing practice tests (`e2e/weak-spots.spec.ts`), which expect the first sentence. An `AGENTS.md` bullet under "Writing e2e tests": before weak spots practice, fix the draw with `fixRandom`.
   - Reword the comments that would now mislead: `+page.svelte:24` and `src/lib/grammar/GapExercise.svelte:26` (the count is no longer the reviews so far in practice), and `src/lib/grammar/options.ts:12` ("without any randomness" is about that function only).
   - Docs: in the weak spot bullet of `docs/agents/study.md`, replace "So each practice starts a point on the same sentence with the same option order" with the drawn first sentence. Keep the rest of that sentence: practice never takes an item off the list.
2. **Practise in a drawn order.**
   - Red (`weak-spots.test.ts`): `practiceOrder(['a', 'b', 'c'], random)`, with draws 0.9, 0.1, 0.5, gives `['b', 'c', 'a']`; with a constant draw, the order it was given.
   - Red (`e2e/weak-spots.spec.ts`): with `fixRandom(page, 0.5, 0.5)`, and `card:e2e-brot:de-en` seeded three times and `card:e2e-brot:en-de` twice, the list still has "das Brot → bread" first and practice starts on "bread".
   - Change: `practiceOrder` in `weak-spots.ts`. In the page, `queueFor` keeps the sorted spots in `$state.raw` for the list and returns them in practice order. `fixRandom` gains `factor = 1`, which multiplies the value after each draw.
   - Same commit: `fixRandom(page, 0)` in the practice test of `e2e/a11y.spec.ts:270-289`, which expects the card first.
   - Docs: add the drawn order to the same `study.md` bullet. Remove item 58 from `docs/todo.md`.

## Tests touched by user-visible text

No string changes. Tests that depend on the practice order or first sentence: `e2e/weak-spots.spec.ts` (the three practice tests) and `e2e/a11y.spec.ts:270-289`. `e2e/layout.spec.ts:408-426` and `e2e/home.spec.ts:538-558` do not start practice.

## Deviations
