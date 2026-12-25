# Plan 75: Clearer progress

Implement after plans 72 to 74. Line numbers are from `64f1107`, before them.

## Problem

`docs/todo.md:27`: "Clearer progress. Home shows only "started"; add "learned" and a forecast of upcoming reviews."

What exists:

- Home shows "started of total" and "to study" for the stored level (`src/routes/+page.svelte:94-107`). `levelProgress` counts only `started` and `total` (`src/lib/stats/progress.ts:9-12`); suspended items count as started (`progress.ts:23`).
- Home's one forward-looking number is "Review N due", what is due now at every level (`+page.svelte:46`, `:110-111`).
- A stored schedule holds `dueAt` and `scheduledDays` (`src/lib/scheduling/schedule.ts:4-16`). A spike with `ts-fsrs` 6.0.1 (FSRS-6) showed `scheduledDays` equal to the interval in days in the Review state, and 0 in the learning and relearning states. A new card graded Easy gets 8 days, then Good 39.
- `buildReviewQueue` passes every card and point of the content to `queueWithin` with no new allowance (`src/lib/review/queue.ts:12-29`), which drops suspended and new items and keeps those with `dueAt <= now` (`src/lib/scheduling/queue.ts:102-108`).
- Calendar arithmetic on day keys is in `src/lib/time/day.ts` (`dayKey`, `nextDayKey`, `daysBetween`).

## Decisions

Answered by the user:

- **What is "learned"?** A scheduled interval of 21 days or more.
- **What is the forecast?** Reviews due on each of the next 7 days.
- **Where does the forecast go?** Below the home links, in its own block, so it does not push them down.
- **The empty line:** “Nothing more due in the next 7 days”, which stays true beside “Review N due”.

Settled by me (override at approval):

- **Reading "learned":** `parseSchedule(schedule).scheduledDays >= 21`. An unreadable schedule is not learned. A lapse puts the item into relearning (0 days), so it stops counting until its interval is 21 days again. An item marked "I know this" starts at 8 days, so it is not yet learned. Suspended items still count, as they do for "started".
- **Where "learned" shows:** in the existing lines: "Flashcards: 0 of 6 cards started, 0 learned, 6 to study", and the same for "Grammar:". One line per module stays.
- **What the forecast counts:** what Review would offer: cards and points of every level, not suspended, still in the content. Every level matches the "Review N due" link. New items are not forecast.
- **The days:** tomorrow to seven days on, by local date. An item due later today, not yet due, would otherwise appear nowhere, so a “Later today” row shows when there is one. What is due now is left to the review link.
- **Assumption in the numbers:** an item is counted on the day it is now due; reviews done before then are not predicted.
- **Form:** a table captioned “Coming up in the next 7 days”, each row a `<th scope="row">` date such as “Tue 9 Jun” (or “Later today”) and a count, with no header row, zero days included. When every count is zero, “Later today” included, the empty line replaces it. No chart, and no `<li>`.
- **Place and markup:** after the Flashcards, Grammar and Settings links (`src/routes/+page.svelte:140-142`) and any home link plans 72 and 74 add, in its own `{#if loaded && !storeError}` block: a `<div class="forecast">` holding the table or the empty line. It shows with or without a stored level. The border and radius go on the wrapper, since a collapsed table takes no radius.
- **Home computes the due queue twice** (for “Review N due” and for the forecast). Not changed; the phone speed check in `docs/manual-checks.md` covers it.
- **No storage change:** everything is derived from stored records; no version bump.

## Cycles (one commit each, suite green at every commit)

1. **Count learned items.** Red, in `progress.test.ts`: a record with `scheduledDays` 21 counts as learned, 20 does not, for a card and a point; a suspended learned card counts; an unreadable schedule does not. The `toEqual` expectations at `:85-86`, `:94-95`, `:126-127` and `:141-142` gain `learned: 0`. Change: `Count` gains `learned`. Files: `src/lib/stats/progress.ts`, `progress.test.ts`.

2. **Home shows learned.** Red e2e: the exact progress strings in `home.spec.ts` gain “0 learned” (list below), and a new test, with the clock fixed at `SEED_TIME`, imports level A1 and one `card:e2e-brot:de-en` record with `scheduledDays` 21 and `dueAt` after `SEED_TIME`, and sees “Flashcards: 1 of 6 cards started, 1 learned, 5 to study”. The import goes through a new `importRecords(page, records, { level })` helper in `e2e/seed.ts` that writes a `schemaVersion` 3 export; `importCard` in `home.spec.ts:220` is private to one describe and writes version 1. If plan 72’s `importMisses` is there, the two share the import steps. Change: the two lines in `+page.svelte`. Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`, `e2e/seed.ts`.

3. **Name a day.** Red, in `day.test.ts`: `dayLabel('2026-06-09')` is “Tue 9 Jun” and `dayLabel('2026-09-30')` is “Wed 30 Sep”. Change: `dayLabel(key)` in `day.ts`, taking the parts from `formatToParts` of an `en-US` formatter with `timeZone: 'UTC'` and `numberingSystem: 'latn'` (as `formatterFor` does, `day.ts:6-12`) and ordering them itself, so neither the device locale nor ICU punctuation changes the text. Files: `src/lib/time/day.ts`, `day.test.ts`.

4. **Forecast the reviews.** Red, in a new `src/lib/stats/forecast.test.ts`, with explicit time zones: `reviewForecast({ content, records, now, timeZone })` returns `laterToday` and seven `{ day, count }` entries from tomorrow; a card and a point due tomorrow are counted together; day 7 is in and day 8 out; what is due now, including what fell due earlier today, is in neither; a suspended record, a new schedule and a record whose item is not in the content are left out; an instant near midnight falls on the local date of the zone given; the runtime zone is looked up once (as `due.test.ts:312`). Change: `src/lib/stats/forecast.ts`. `timeZone` defaults to `runtimeTimeZone()` and is passed down (`docs/agents/progress-and-marking.md:19`). It takes the items from `buildReviewQueue` with `now: Number.POSITIVE_INFINITY`, so both rules stay in one place; a `ReviewItem` has no due time, so it looks up each record by key and calls `parseSchedule`, drops `dueAt <= now`, then buckets by `daysBetween(dayKey(now), dayKey(dueAt))`; the day keys come from `nextDayKey`. Files: `stats/forecast.ts`, `forecast.test.ts`.

5. **Home shows the forecast.** Red e2e, `timezoneId: 'UTC'`: grade the four `a2-house` cards at `SEED_TIME`, move the clock on one day, open home: the table has seven rows, “Tue 9 Jun” holds 4, and the table follows the Settings link. Change: the block and table in `+page.svelte`, placed as in Decisions. Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

6. **Later today.** Red e2e: an imported record due later on the fixed clock’s day gives a “Later today” row with 1. Change: `+page.svelte`. Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

7. **Nothing coming.** Red e2e: after `makeCardsDue`, with all four cards overdue, home shows “Review 4 due”, “Nothing more due in the next 7 days” and no table; with nothing stored it shows the same line. Change: `+page.svelte`. Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

8. **Style, accessibility and layout.** Red e2e in `layout.spec.ts`: the `.forecast` wrapper has the panel’s border. Guards: `a11y.spec.ts` home with the table, light and dark; at 320px with the table shown, no sideways scroll and `expectInsideViewport` (`layout.spec.ts:381`) on the table cells, which the every-control loop does not reach. Change: a `.forecast` rule beside `.progress` (`src/app.css:183`). Files: `src/app.css`, `e2e/layout.spec.ts`, `e2e/a11y.spec.ts`.

9. **Docs** (no test). `README.md:38` (what home shows, and what “learned” means) and `README.md:95` (`stats` also computes the forecast); `docs/agents/ui.md` Dashboard (the forecast sits below the home links and covers every level); remove item 13 from `docs/todo.md`; in `docs/manual-checks.md`, extend “Home page speed on a phone” to the forecast, which counts every level a second time, and add: on a phone, home with the forecast reads well.

## Tests touched by user-visible text

- `e2e/home.spec.ts:85`, `:88`, `:106`, `:116`, `:119`, `:164`, `:205`, `:214`, `:256` — exact progress lines, which gain "0 learned" (cycle 2). Line `:164` is after all four reviews of two points, still 0 learned.
- `src/lib/stats/progress.test.ts:85-86`, `:94-95`, `:126-127`, `:141-142` — exact `levelProgress` results (cycle 1).

## Deviations

- Cycle 8 (`f9538b0`) also changed `e2e/home.spec.ts` and `e2e/seed.ts`: the `scheduledBrot` helper moved to `seed.ts` so that the accessibility and layout specs can use it.
