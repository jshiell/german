# Plan 90: Mark a word known in one write

## Problem

To-do item 52 (`docs/todo.md`): "I know this" can half-save.

- `markWordKnown` marks a word's cards one at a time (`src/lib/flashcards/review.ts:99-115`), and each `markKnown` call ends in its own `putRecord` (`src/lib/flashcards/review.ts:86`), which is its own transaction (`src/lib/progress/idb-store.ts:193-197`).
- If the second write fails, the first stays. The next press skips it as no longer new (`src/lib/flashcards/review.ts:80`), so `marked` is empty when the second is reached and it gets no one-day delay (`src/lib/flashcards/review.ts:109`).
- Reproduced with a temporary test that made the second `put` throw: the first card was stored, and after a second call both cards were due at the same instant.
- The session keeps the item and shows the error when `markKnown` rejects (`src/lib/study/study-session.svelte.ts:196-201`), so the screen needs no change.
- The store already writes across rows in one transaction through `writeAtomically` (`src/lib/progress/idb-store.ts:23-45`), as `saveReview` does (`src/lib/progress/idb-store.ts:205-213`).
- `markKnown` has one production caller, `markWordKnown` (`src/lib/flashcards/review.ts:110`); the rest are its tests. `markKnown` in the study session is a different function.
- The store from `openProgressStore` is the only implementation of `ProgressStore` (`src/lib/progress/store.ts:7`).

## Decisions

1. **How are the two writes made one?** A new store method, `putRecords(records)`, which writes all of them in one transaction. `markWordKnown` builds both records, then writes once.
   - Undo the first write when the second fails: the undo can fail too, and the store has no delete.
   - Let a later press work out that the sibling was just marked and add the delay: the half state still exists until then.
   - This reverses plan 66 ("Are the two writes atomic? No", `docs/plans/66-already-know.md:34`) and plan 83, which did not take one transaction (`docs/plans/83-stale-home-and-silent-failures.md:50-54`). Since plan 83 the screen stays after a failed save, so pressing again is the normal path.
2. **What does `putRecords` do with a bad record or an empty list?** It checks every record before opening the transaction, so one bad record saves none. An empty list writes nothing and does not call `onWrite`, so a press that marks nothing starts no sync.
3. **The reads before the write.** They stay outside the transaction, as now; `docs/todo.md` already leaves the same gap in `reviewItem` alone.
4. **Words already half-saved.** Not repaired: the unmarked card is still new and is offered as usual, so all that is lost is the one-day gap.
5. **Keep `markKnown`?** No (user's choice). It would be left with only tests as callers. Its existing tests are edited to call `markWordKnown` with `cards: [card]`, in their own commit, before the production code changes. Its `timeZone` and `delayToNextDay` inputs go with it: no caller passes a zone.
   - Keep it exported: no test is edited, but dead code and a second write path stay.
6. **Version numbers.** Neither changes: the stored record shape and the database structure are the same.
7. **Browser test.** None. Nothing on screen changes, and a failed `markKnown` in the session is already tested (`src/lib/study/study-session.test.ts:522-532`).

## Cycles (one commit each, suite green at every commit)

1. **The store can write several records at once.**
   - Red (`src/lib/progress/store.contract.ts`): `putRecords` with two records keeps both after a reopen; with a good record followed by a bad one it rejects and stores neither.
   - Red (`src/lib/progress/store.test.ts`): when the second `put` throws, `putRecords` rejects with that message and stores neither. The first call must reach the real method:
     ```ts
     const put = IDBObjectStore.prototype.put;
     const spy = vi
     	.spyOn(IDBObjectStore.prototype, 'put')
     	.mockImplementationOnce(put)
     	.mockThrowOnce(new Error('put failed'));
     ```
     Restore the spy in `finally`, before reading. Also add `putRecords` to the "runs after" table (ends `:444`) and `putRecords([])` to the "does not run after" table (ends `:461`).
   - Minimal change: `putRecords` in `src/lib/progress/store.ts` and `src/lib/progress/idb-store.ts`: parse all, return if none, `writeAtomically` on `records`, then `onWrite()`.
2. **Test known words through `markWordKnown`.** Tests only, green against today's code.
   - In `src/lib/flashcards/review.test.ts`, change the `markKnown` calls (`:119-195`, `:278-290`) to `markWordKnown` with `card` and `cards: [card]`; `true` becomes `[card.key]` and `false` becomes `[]`. Rename the `describe` and drop the `markKnown` import. The other assertions stay as they are.
   - Guard: with `card` graded, `markWordKnown` from the English card returns only its key, and it is due exactly 8 days after `now`: no delay when only one card is marked.
3. **A word's cards are marked together.**
   - Red (`src/lib/flashcards/review.test.ts`): with the second `put` throwing (the spy of cycle 1), `markWordKnown` rejects and no record is stored; calling it again returns both keys, and the second card's `dueAt` equals `startOfNextDay` of the first card's `dueAt`.
   - Minimal change (`src/lib/flashcards/review.ts`): a private function returns the record to write for one card, or nothing; `markWordKnown` collects them, delays one only when an earlier record has been built, and calls `putRecords` once. Delete `markKnown`; its doc comment goes to `markWordKnown`.
   - `docs/agents/study.md:12`: name `markWordKnown`, and say a word's cards are written together.
   - `docs/todo.md`: remove item 52, as earlier finished items were.

Finish with `npm run verify`.

## Tests touched by user-visible text

None: no text on screen changes.

## Deviations
