# Plan 55: Keep the home page fast as progress grows

Branch `plan-55-home-page-speed`.

## Problem

R2 in `docs/todo.md`: the home page slows down as progress grows.

- `dayKey` defaults its zone to `runtimeTimeZone()`, which builds an `Intl.DateTimeFormat` to read it, on every call (`src/lib/time/day.ts:18-20`, `:53`).
- `studyCounts` builds one queue for each deck until one has something to study, then one for the level and one for the points (`src/lib/stats/due.ts:42-61`). Each queue recounts today's new items, with a `dayKey` call for every distinct key of its own kind in the log, plus one for today (`src/lib/scheduling/queue.ts:21-35`, `:59`). Once today's session is finished, every deck is visited.
- `currentStreak` calls `dayKey` for every log entry and passes no zone (`src/lib/stats/streak.ts:13-19`). The home page calls both without one (`src/routes/+page.svelte:41-52`). R2 does not name the streak; it is in scope by the user's choice.

Measured on 2026-12-23 with a throwaway Node script (removed): B1 content (42 decks, 942 cards), 600 cards learned and none due.

| Log reviews per card | `studyCounts` | the same, zone passed | `currentStreak` | the same, zone passed |
| --- | --- | --- | --- | --- |
| 1 | 1023 ms | 47 ms | 47 ms | 10 ms |
| 4 | 988 ms | 54 ms | 168 ms | 11 ms |
| 10 | 929 ms | 56 ms | 338 ms | 31 ms |

Unverified assumption: browsers, phones included, pay a similar cost for the lookup. Only Node was measured.

## Decisions

1. **The streak is fixed too** (user). Its cost grows with every review.
2. **The zone is looked up once per calculation, as a default parameter** of `currentStreak`, `buildKeyedQueue` and `studyCounts`, with `runtimeTimeZone` exported from `day.ts`. It is never kept between calls: days follow the device when it travels (`docs/agents/ui.md:8`).
3. **`buildKeyedQueue` is split into the allowance and the queue**, and stays as their composition. `studyCounts` works out the card allowance once and builds each card queue from it. An optional override on `buildKeyedQueue` was rejected: it could disagree with the log passed beside it.
4. **The card limit rule stays in `flashcards/queue.ts`**: `newCardAllowance` there pairs the `card:` prefix with `NEW_CARDS_PER_DAY`, for `buildQueue` and `studyCounts` alike, so the home count cannot drift from the study page.
5. **Only the three entry points default the zone.** `newItemsToday`, `newAllowance`, `newCardAllowance` and `dayAfter` require it, so a caller cannot forget it and bring back a lookup per item.
6. **Tests count lookups and date formats**, not time, by spying on `Intl.DateTimeFormat.prototype` (checked in a spike to work). Timings differ between machines.
7. **`extraToday` on the home page is left alone**: it is one lookup.
8. **`parseSchedule` and the `Map` built for each queue are left alone**: the 50 ms with the zone passed includes them.
9. **The streak's search for the next day is left alone.** `startOfNextDay` still costs a few dozen date formats for each day of the streak; R2 is about lookups and recounts.

## Cycles (one commit each, suite green at every commit)

Tests that spy use `afterEach(() => vi.restoreAllMocks())`. A test that mocks the zone reads the real `resolvedOptions()` into a constant **before** spying, and returns it with `timeZone` replaced: reading it inside the mock's argument counts as a call.

1. **The streak looks up the zone once.** Test (`src/lib/stats/streak.test.ts`): `currentStreak` with no zone, over a log of several entries on several days, calls `resolvedOptions` once. Change: export `runtimeTimeZone`; `currentStreak` takes `timeZone: string = runtimeTimeZone()`; `dayAfter` requires it. Files: `src/lib/time/day.ts`, `src/lib/stats/streak.ts`, `streak.test.ts`.
2. **A queue looks up the zone once.** Test (new `src/lib/scheduling/queue.test.ts`): `buildKeyedQueue` with no zone, over a log of several keys with the queue's prefix, calls `resolvedOptions` once. Change: the same default on `buildKeyedQueue`; `newItemsToday` requires the zone. The study pages call it through `buildQueue` and `buildPointQueue` without a zone, so each queue they build drops to one lookup. Files: `src/lib/scheduling/queue.ts`, `queue.test.ts`.
3. **`studyCounts` looks up the zone once.** Test (`src/lib/stats/due.test.ts`): with no zone, several decks and a log, one call. Change: the same default on `studyCounts`, which passes it to every queue. Files: `src/lib/stats/due.ts`, `due.test.ts`.
4. **The zone is not kept between calls** (guard: default parameters cover it). Tests, with reviews at `2026-06-09T23:30Z` and `2026-06-10T00:30Z` and `now` `2026-06-10T12:00Z`; set `mockReturnValue` to one zone, then again to the other (not `mockReturnValueOnce`):
   - `streak.test.ts`: `currentStreak` is 2 in `UTC` and 1 in `America/Los_Angeles`, where both reviews fall on 9 June.
   - `due.test.ts`: with those two reviews of two card keys, `studyCounts` allows 9 new cards in `UTC` (one was today) and 10 in `America/Los_Angeles` (none was), over content with at least 10 new cards.
5. **The home card counts match the study queues** (guard, committed before the split so that it protects it). Test (`due.test.ts`): with due, suspended and new cards, a part-used allowance and `extra`, `studyCounts().cards` equals the length of `buildQueue` over the level's cards, and `firstDeck.cards` that over the first deck's. File: `due.test.ts`.
6. **New cards are counted once.** Test (`due.test.ts`): with 10 `card:` keys first reviewed today, no `point:` keys and no `extra`, so that every deck is visited, `formatToParts` is called 12 times (10 keys and today for cards, today for points), for one deck and for five; clear the spy between the two. Change: in `scheduling/queue.ts`, `newAllowance` (the day's allowance less today's new items, never below 0) and `queueWithin` (suspended items skipped, due items by due time, then new ones up to an allowance), with `buildKeyedQueue` composing them; `newCardAllowance` in `flashcards/queue.ts`, used by `buildQueue`; `studyCounts` calls it once, with `extra?.cards` defaulting to 0, and `queueWithin` for each card queue. Files: `src/lib/scheduling/queue.ts`, `src/lib/flashcards/queue.ts`, `src/lib/stats/due.ts`, `due.test.ts`.
7. **Docs.**
   - `docs/agents/progress-and-marking.md`: a calculation that reads many dates takes the zone as a `runtimeTimeZone` default and passes it down; nothing keeps it between calls. Amend the line on unit tests passing an explicit zone: tests of the default count lookups or mock the zone.
   - `docs/manual-checks.md` (new): home page speed on a phone, unverified. Steps: import a large review log, finish the day's session, open the home page. Expected: the counts appear without a noticeable wait. Plan 55.
   - `docs/todo.md`: remove R2; the "Suggested order" line becomes "R3 and R4 as one plan".
   - Repeat the timing above with a throwaway script and put the new figures in the hand-over report.

## Tests touched by user-visible text

None: no user-visible string changes.

## Deviations

- `buildQueue` defaults the zone too, a fourth place beside Decision 5's three: `newCardAllowance` requires it and the study page passes none (`5fe7bce`).
