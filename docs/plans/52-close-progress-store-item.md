# Plan 52: Close the wide ProgressStore item

Item 7 of `docs/todo.md`. Branch `52-close-progress-store-item`.

## Problem

Item 7 says `ProgressStore` is wide and a type-level split would let the study pages take a narrower type, with a small payoff: "do it only if something else makes the narrower type useful."

`src/lib/progress/store.ts` declares 15 methods and `close`. Who calls them, at `b3561c8`:

| Caller | Methods |
| --- | --- |
| Study: `study-session.svelte.ts`, the three review modules, `flashcards/[deck]/+page.svelte` | `getRecord`, `putRecord`, `listRecords`, `saveReview`, `listReviewLog`, `getAllowance`, `setAllowance` |
| Home page | `getLevel`, `listRecords`, `listReviewLog`, `getAllowance`, `countSkippedRecords` |
| Level pages (`flashcards`, `grammar`, `grammar/practice`) | `getLevel` |
| Settings page | `getLevel`, `setLevel`, `replaceAll`, `exportData`, `setLastExportAt`, `getLastExportAt`, `hasProgress` |
| Tests only | `close` |

Nothing makes a narrower type useful now: there is one implementation (`src/lib/progress/idb-store.ts`), and the tests open that implementation (`store.test.ts`, `study-session.test.ts`, the two review tests, `schedule.test.ts`) rather than writing a fake that a smaller type would shrink.

## Decisions

1. **No split, no narrower types** (user). The condition the item set has not been met.
2. **The decision goes under "Leave alone" in `docs/todo.md`**, so a later architecture read does not raise it again.
3. **"Worth changing" says "Nothing open."**: item 7 is its only item.

## Cycles (one commit each, suite green at every commit)

1. **Close todo item 7** (docs only, TDD-exempt). In `docs/todo.md`, replace item 7 with "Nothing open.", and add to "Leave alone": "`ProgressStore` as one interface: one implementation, and no test or caller needs a narrower type (plan 52)". Commit this plan file with it. Run `npm run verify`. Files: `docs/todo.md`, `docs/plans/52-close-progress-store-item.md`.

## Tests touched by user-visible text

None.

## Deviations
