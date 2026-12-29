# Plan 87: Offer the whole day's reviews from the start of the day

Line numbers are from `b13921f`. Item 57 of `docs/todo.md`.

## Problem

**A card is due at its exact time, so more can appear later the same day.** The only due check is
`dueAt <= now` in `queueWithin` (`src/lib/scheduling/queue.ts:108`). Flashcard decks
(`src/lib/flashcards/queue.ts:43`), grammar practice (`src/lib/scheduling/queue.ts:126`), Review
(`src/lib/review/queue.ts:33`) and the home study counts (`src/lib/stats/due.ts:57`) all go
through it. The forecast counts the rest of today in a "Later today" row
(`src/lib/stats/forecast.ts:44-46`, `src/routes/+page.svelte:175-180`).

**What the scheduler wants back the same day.** A spike walked every grade sequence five deep from
a new card with `createScheduler()` (ts-fsrs 6.0.1, FSRS-6). The only intervals under a day were
1, 5.5 and 10 minutes while learning, and 10 and 15 minutes while relearning. All are inside the
session's 20-minute repeat window (`src/lib/study/session.ts:4`, `:36`), so during a session these
items already come round again at once. A session left part way leaves some of them due a few
minutes ahead.

**What offering early changes in the scheduling.** For FSRS-6, `fractionalDays` is false
(`node_modules/ts-fsrs/dist/index.mjs:1087`), so elapsed days are counted between UTC dates
(`node_modules/@open-spaced-repetition/srs-kit/dist/esm/chrono/date/index.js:80`, `:101-105`). The
spike reviewed a card again on the same UTC date as its last review, graded Good: stability did not
grow. See decision 3.

A trial of the change on a copy of the repo (without git, so `agents-doc.test.ts` could not run)
failed six unit tests and one of 506 e2e tests, all listed below. The trial worked out the end of
the day only for stored records, so it did not fail a seventh, the pinned count in
`due.test.ts`, which the planned code will. Cycle 2's own `npm run verify` is the proof.

## Decisions

1. **What is due.** *Recommended:* anything due before the next local midnight, on the device's
   calendar. This is what item 57 asks for.
2. **Items the scheduler wants back minutes later.** *Recommended:* keep the session rule (due
   within 20 minutes: it comes round again in the same session). If the session is left first, the
   item is offered again at once, like everything else due today. Rationale: one rule, and nothing
   turns up on a later refresh. It also matches repeats inside a session, which have no timer
   (`docs/agents/study.md`). The visible effect: a new point answered right once still counts as
   "to study" on home.
   - Not taken: (b) items in learning or relearning keep their exact time. Home looks finished
     right after leaving a session, but a refresh ten minutes later shows more, which is the
     complaint in item 57, and the queue has two rules.
3. **Reviewing a few hours early.** *Recommended:* accept it, and pass the scheduler the real time
   of the review. Cost: the elapsed time can count one UTC day fewer, so growth is slightly smaller.
   When the early review falls on the same UTC date as the last one (a card with an interval of
   about a day), it uses FSRS's short-term rule: Hard, and Good except at very low stability, leave
   stability as it was; Easy can still raise it and Again lowers it
   (`node_modules/ts-fsrs/dist/fsrs-6-CsW_0HyY.mjs:198-203`, `:224`). For a one-day card that is
   about one extra review, as the next one normally falls on a later UTC date. East of UTC it takes
   an evening review and another just after midnight. West of UTC it is likelier: in New York, a
   review at 20:00 and the next at 08:00 are on one UTC date.
   - Not taken: (b) tell the scheduler the review happened at the due time: it stores a false
     review time. (c) hold back anything reviewed in the last few hours: a second rule, and cards
     again appear during the day.
4. **The forecast's "Later today" row.** *Recommended:* remove it. Everything it counted is now in
   "Review N due".
5. **A one-day interval on a 25-hour day.** *Recommended:* accept it. An interval is a multiple of
   24 hours, so a one-day card graded in the first hour of the day clocks go back is due again the
   same day, and is offered again after each such grade until that hour is over. Once a year.
6. **Where the code goes.** *Recommended:* `queueWithin` takes `dueBefore` (the first instant not
   due) in place of `now`; its callers pass `startOfNextDay` (`src/lib/time/day.ts:56`). The
   forecast needs every scheduled item, and passes `now: Infinity` today
   (`src/lib/stats/forecast.ts:41`), which `startOfNextDay` cannot take, so `review/queue.ts`
   gains `scheduledReviews(content, records)`. The pages do not change for the queues.

## Cycles (one commit each, suite green at every commit)

Run `npm run verify` before each commit.

1. **Name the forecast's queue.** (Refactor, no behaviour change. Guard:
   `src/lib/stats/forecast.test.ts`.)
   - Change: add `scheduledReviews(content, records)` to `src/lib/review/queue.ts`, returning what
     `forecast.ts:41` asks for now, and use it there. Move the comment at `forecast.ts:40` with it.
2. **Offer the whole day.**
   - Red: in `src/lib/scheduling/queue.test.ts`, with `timeZone: 'Europe/Berlin'`, an item due
     later the same local day is queued, and one due at the next local midnight is not.
   - Red, one for each other caller: in the three tests named below ("Keep the one-hour row"),
     an item an hour ahead is now offered and one 24 hours ahead is not.
   - Guard (e2e, `e2e/review.spec.ts`): in a `describe` with `test.use({ timezoneId: 'UTC' })`,
     with `page.clock.setFixedTime(new Date(SEED_TIME))` and
     `importRecords(page, [scheduledBrot(1, '2026-06-01T18:00:00.000Z')])`, `/review` shows
     "1 item left".
   - Change: `queueWithin` takes `dueBefore`; `buildKeyedQueue`, `buildQueue` and
     `buildReviewQueue` pass `startOfNextDay(now, timeZone)`; `buildReviewQueue` gains an optional
     `timeZone`; `studyCounts` works it out once, not once a deck; `scheduledReviews` passes
     `Infinity`.
   - Say "due today" in the doc comments at `scheduling/queue.ts:85`, `flashcards/queue.ts:32`,
     `grammar/queue.ts:17`, `review/queue.ts:23` and `stats/due.ts:15`.
   - Update the tests that pin exact-time behaviour (see below).
   - Files: `scheduling/queue.ts`, `flashcards/queue.ts`, `grammar/queue.ts`, `review/queue.ts`,
     `stats/due.ts`, their tests, `e2e/review.spec.ts`, `e2e/home.spec.ts`.
3. **Drop "Later today".** (Straight after cycle 2: until then home counts today's later items
   both in Review and in this row.)
   - Red: in `src/lib/stats/forecast.test.ts`, an item due later today appears nowhere in the
     forecast, and the result has no `laterToday`.
   - Change: remove `laterToday` from `Forecast`. Replace the `dueAt <= now` skip
     (`forecast.ts:44`) with a skip of anything due today or earlier (`ahead < 1`); deleting only
     the `laterToday` branch would read `days[-1]`. In `src/routes/+page.svelte`, take
     `laterToday` out of `comingUp` (`:80-82`) and remove its row. Update the doc comments in
     `forecast.ts:9-19`. In `README.md:38` the table shows "each of the next 7 days".
   - Update the three e2e specs that use an 18:00 record to get a table (see below).
4. **Docs.** (No test.) In `docs/agents/study.md`, add: an item is due from the start of its local
   day (`queueWithin` takes `dueBefore`), a session left part way offers its short repeats again at
   once, and decision 3's cost. In `README.md:39`, say Review offers everything due today. Remove
   item 57 from `docs/todo.md`.

## Tests touched by user-visible text

Cycle 2. Keep the one-hour row, now asserting the item is offered, and add a 24-hour row as the
"not due" case:

- `src/lib/flashcards/queue.test.ts`: "leaves out a card that is not yet due".
- `src/lib/review/queue.test.ts`: "guard: leaves out new, suspended and not-yet-due items" (pass
  `timeZone: 'UTC'`).
- `src/lib/stats/due.test.ts`: "counts a due card and leaves a not-yet-due one out".

Also cycle 2, move "not due" from one hour ahead to 24:

- `src/lib/stats/due.test.ts`: "skips a first deck with nothing to study", "has no first deck when
  nothing is due or new", "counts cards as the card queues do".

Also cycle 2:

- `src/lib/stats/due.test.ts`, "counts today’s new items once": the pinned `[12, 12]` rises by the
  date lookups `startOfNextDay` makes. Assert instead that five decks take as many as one, and more
  than none, and update its comment.
- `e2e/home.spec.ts:118`, "a point answered right leaves the count and counts as started": fix the
  clock at `SEED_TIME` in UTC, so the run cannot straddle midnight. After one right answer assert
  "Grammar: 1 of 2 points started, 0 learned, 2 to study" and "Practise 2 points" (decision 2).
  Then answer the sentence a second time and assert the present text, "1 to study" and "Practise 1
  point". Keep the second answer in this test: the streak tests share `reviewHaben`.

Cycle 3:

- `src/lib/stats/forecast.test.ts`: every use of `laterToday`, including "counts what falls due
  later today apart from the days".
- `e2e/home.spec.ts:395`, "gives what falls due later today a row of its own": replace with a test
  that the 18:00 card shows as "Review 1 due" and in no table.
- `e2e/a11y.spec.ts:275` and `e2e/layout.spec.ts:449`: the record moves to
  `2026-06-02T18:00:00.000Z`, so there is still a table.

Unchanged: "Nothing more due in the next 7 days" (`e2e/home.spec.ts:413`, `:420`,
`e2e/layout.spec.ts:629`).

## Deviations

- "Offer every card due today": in `e2e/home.spec.ts`, the second visit to the point's practice page takes one answer, not two as the plan said. That answer graduates the point, so the session ends with no repeat to press Next for.
