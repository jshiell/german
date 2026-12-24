# Plan 66: “I know this” for new cards

## Problem

`docs/todo.md` feature 2: each word makes two cards and 10 new cards are offered a day, so someone starting at B1 can skip familiar words only by suspending one card at a time. The goal is a button that marks a new word as known: it is checked in about 8 days, uses none of the daily limit, and another new word takes its place.

What the code does now:

- A deck is every German→English card, then every English→German card (`src/lib/flashcards/cards.ts`, `cardsForDeck`). Two cards with the same `word.id` are one word.
- A card counts against the day's limit when its earliest log entry is today (`src/lib/scheduling/queue.ts:21-35`). Grading Easy writes a log entry (`src/lib/scheduling/review.ts:28-36`), so it uses up one of the 10.
- A card is new when it has no readable schedule or its state is `NEW_STATE` (`src/lib/scheduling/queue.ts:78-79`).
- `newAllowance` takes the log but not the records (`src/lib/scheduling/queue.ts:49-58`). Its callers are `buildKeyedQueue` (same file, `:97`) and `newCardAllowance` (`src/lib/flashcards/queue.ts:18-25`), which `buildQueue` and `studyCounts` (`src/lib/stats/due.ts:44`) use. All three already hold the records.
- The study session reads records only in `load()` (`src/lib/study/study-session.svelte.ts:73-88`), so they are stale after a grade.
- Due cards are sorted by due time alone (`src/lib/scheduling/queue.ts:82`), in study and in `/review` (`src/lib/review/queue.ts`). Two cards of a word scheduled at the same instant would be shown back to back, which the deck order avoids on purpose (`src/lib/flashcards/cards.ts`, `cardsForDeck`).
- A finished session with nothing graded shows “Nothing to study” (`src/lib/SessionDone.svelte`).

Spike (ts-fsrs 6.0.1, throwaway, deleted): a new card graded Easy is due in 8 days with state 2; `reps` rises by 1 on every review, Again included. So a card that has only ever been graded has `reps` equal to its number of log entries, and a card scheduled without a log entry has one more.

## Decisions

- **Where is it offered?** A button in card study. — Asked; no new screen, and the learner judges one word at a time.
- **What does it do?** Schedules the card as an Easy (about 8 days) without using the daily limit; the first check does not count as new. — Asked.
- **Which cards?** Both directions of the word, each only if it is itself new and not suspended. — Asked (“both”); the condition protects a schedule already earned.
- **Do both come due together?** No. When both directions are marked, the English→German one is due from the start of the local day after its Easy date (about 9 days). A single direction keeps the Easy date. — Asked; neither check gives away the other.
- **Is the word replaced?** Yes. — Asked.
- **How many cards does the refill add?** Every free new-card slot: each new card from `queueFor` that is not queued joins the end. Usually one per card removed, more after earlier Suspends or past midnight, never past the daily limit. — Asked; simpler than capping.
- **How is it stored?** No log entry. A key whose `schedule.reps` is higher than its log entry count is not counted as new. No change to the record shape, IndexedDB version or `schemaVersion`. — Asked; marking alone does not count toward the streak.
- **When is it shown?** After Reveal, on a new card only. Not on the typed form: untick Typed to use it. — Asked.
- **Undo?** None; the card is checked in about 8 days and can be graded Again then. — Asked.
- **Grammar points and `/review`?** No button. — The request is about words, and `/review` holds no new cards.
- **What is “new” on screen?** New in the records read at load and not graded since. `markKnown` also re-reads the stored record before writing. — A card graded Again comes back and must not offer the button.
- **Are marked words counted in “N reviewed”?** No. A session where every word was marked ends with “Nothing to study”. — Nothing was reviewed, and the message is true at that point; a new message is not worth a second end state.
- **Do marked cards count as “started” on home?** Yes (`src/lib/stats/progress.ts:37-38`), unchanged. — They are scheduled.
- **Are the two writes atomic?** No; each card is saved on its own. — A failure shows the storage error and leaves at worst one direction still new, which the learner can mark again.
- **Damaged log rows** (dropped by the store) can make `reps` exceed the count, so that key is not counted as new. — Harmless: it is one extra new card that day.

## Cycles (one commit each, suite green at every commit)

1. **The limit ignores a review that was not logged.** Red: in `src/lib/scheduling/queue.test.ts`, `buildKeyedQueue` with `newPerDay: 1`, one new entry, and a record for another key with `reps: 2` and one log entry today still returns the new entry. Change: `newItemsToday` takes `records` and, for keys first reviewed today only, skips one whose `parseSchedule(...)?.reps` is greater than its log count (no extra `dayKey` calls: `src/lib/stats/due.test.ts` pins their number); `AllowanceInput` and `newCardAllowance` gain a required `records`; `buildQueue` and `studyCounts` pass them. Guard in the same file: a record with `reps: 1` and one entry today still counts (the existing `log`-without-records tests in `src/lib/flashcards/queue.test.ts` cover a key with no record). Files: `scheduling/queue.ts`, `flashcards/queue.ts`, `stats/due.ts`.
2. **Mark a card known.** Red: in `src/lib/flashcards/review.test.ts`, `markKnown` on a card with no record stores a schedule with state 2, `reps` 1, due 8 days on, and writes no log entry. Change: `markKnown({ scheduler, store, card, now })` in `flashcards/review.ts`, using `grade(scheduler, null, 'easy', now)`, `serialiseSchedule` and `putRecord`; returns whether it wrote.
2b. **The first check of a marked card is not new.** Guard, through the real functions, in `src/lib/flashcards/review.test.ts`: `markKnown`, then `reviewCard` 8 days later, then `buildQueue` still offers 10 new cards. Control: an ordinary new card graded Again then Good that day leaves 9.
3. **A started or suspended card is left alone.** Red: `markKnown` on a graded card, and on a suspended one, returns `false` and leaves the record unchanged. Change: move the new-card test at `queue.ts:78-79` into an exported `isNewSchedule(value: unknown)` in `scheduling/queue.ts`, used by both and by `stats/progress.ts:36-38`, which is its negation. Files: `scheduling/queue.ts`, `flashcards/review.ts`, `stats/progress.ts`.
4. **Mark a word known.** Red: `markWordKnown({ scheduler, store, card, cards, now })` marks the card and its other direction and returns both keys; a started sibling is not returned. Change: the function in `flashcards/review.ts`, calling `markKnown` for each card in `cards` with the same `word.id`.
4b. **The second direction waits a day.** Red: with two words marked, `buildReviewQueue` once all are due gives w0 de-en, w1 de-en, w0 en-de, w1 en-de. Also assert that two copies of one stored schedule differing only in `dueAt`, graded at the same instant, get the same next `dueAt` (unverified: that FSRS reads `lastReviewAt` and not `dueAt`; if this fails, stop). Change: when `markWordKnown` marks both, the second in `cards` order is saved with `dueAt = startOfNextDay(dueAt, timeZone)` (`src/lib/time/day.ts`), through an option of `markKnown`; `timeZone` defaults to the runtime's.
5. **Drop and refill a session.** Red: in `src/lib/study/session.test.ts`, `replaceItems(session, dropped, additions)` removes the dropped keys, appends additions whose key is neither queued nor dropped, and leaves the counts. Change: that function in `study/session.ts`.
6. **The session knows which items are new.** Red: in `src/lib/study/study-session.test.ts`, `isNew(key)` is true for an unstored key, false for one with a started schedule, and false after it has been graded. The started fixture needs a schedule from a real grade: the default of `cardRecord()` in `store.contract.ts` is unreadable, so it counts as new. Change: `isNew` in `study-session.svelte.ts`, from `records` plus a `$state.raw` list of keys graded since load.
7a. **Share the read.** Refactor, no behaviour change: extract from `load()` the read of records, log and allowance, and the `queueWith`/`extra` calculation. Existing tests stay green.
7b. **The session marks and drops.** Red: with a `markKnown` option returning two keys, `markKnown()` then `advance()` leaves those out, keeps the counts and returns `true`; `[]` returns `false`; `records` is replaced with a fresh read in both cases (so a card graded in another tab loses the button). Change: option `markKnown?: (input: { store, scheduler, item, now }) => Promise<string[]>`; `kept = replaceItems(session, keys, [])`. Same `saving || kept` guard as `suspend()`.
7c. **It refills.** Red: the next new item from `queueFor` is appended, and a newly due one is not. Change: pass `queueWith(extra)` filtered to new items (against the fresh records) as the additions, with the same `extra` as `load()`.
7d. **“Study more” stays honest.** Red: `moreAvailable` turns false when marking uses up the last new items. Change: recompute it after the fresh read.
7e. **A failed mark.** Guard: a failing option sets `storeError`, returns `false` and keeps the item.
8. **One save at a time.** Guard: a second `markKnown()`, `grade()` or `suspend()` while a mark is saving or kept is refused, and `markKnown()` while a grade or suspend is.
9. **The button.** Red: in `e2e/flashcards.spec.ts`, on `a1-food`, Reveal then “I know this” shows `die Milch` and “4 cards left”, and a reload still shows “4 cards left”. Assert the front before the count. Change: `CardExercise.svelte` takes an optional `markKnown?: () => Promise<boolean>`, shows a `secondary` button after the grade group when it is given, and calls `next()` on `true`; the study page passes the session option (`markWordKnown` over `cardsForDeck(data.deck)`) and gives the prop only when `study.isNew(card.key)`.
10. **Refill and the limit, end to end.** Guard: with `useUpAllowance(page, { kind: 'card', count: 9 })`, `a1-food` offers one card; marking it shows `die Milch` and “1 card left”. Assert the front first: the count text does not change.
11. **Where the button is not.** Guard: a card graded Again that comes back shows no “I know this” (assert Good is visible first); a typed card shows none, before or after Check (assert the answer box or feedback first). `e2e/flashcards.spec.ts`.
12. **Keyboard and tap target.** Guard: in `e2e/keyboard.spec.ts`, from Good, Tab reaches Easy then “I know this”, and Enter moves on with Reveal focused. In `e2e/layout.spec.ts`, “I know this” is a tap target at 375px (added to the study-screen test).
13. **Docs.** `docs/agents/study.md` (the `reps` rule; that only `markKnown` schedules without logging; line 7, a marked card leaves with no grade; line 14, screens also save through `markKnown()`), `README.md:34` (the button), `docs/todo.md` (remove item 2; “Suggested order” becomes “5, as the first new exercise type.”).

## Tests touched by user-visible text

No existing assertion changes (cycle 12 adds one to the study-screen test). The only new string is “I know this”, which no current `getByRole` name pattern matches. Checked: `e2e/keyboard.spec.ts:80-83` tabs from Reveal, not from the revealed card; `e2e/layout.spec.ts:81-83` finds the grade buttons by exact name; `e2e/a11y.spec.ts` will scan the button in its revealed states.

## Deviations

- 93063ec: `isNew` is also false for a suspended record, so the button goes after the first press when the current card was suspended in another tab (found by the audit). The plan named only the graded case.
- 94a5320: `NEW_STATE` is no longer exported; nothing else used it after cycle 3.
- cf155db: the one-day delay keeps the two directions apart only when something else is due between them, or when the learner studies on the first due day. `docs/agents/study.md` records this limit; the Decisions wording “neither check gives away the other” overstates it.
