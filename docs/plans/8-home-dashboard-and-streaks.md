# Plan 8: Home dashboard and streaks (module 7 of plan 1)

Implements module 7 of `docs/plans/1-german-review-site.md`: a streak of consecutive review days, per-level progress, due counts per module and one "continue" link each, on the home page. Local-first, no schema change, no new dependency.

## Problem

Plan 1 module 7 asks for: a streak that counts consecutive days with at least one review and resets after a missed day, using the injected clock; per-level progress; due counts per module; "continue" shortcuts. Files named: `src/routes/+page.svelte`, `src/lib/stats/*`.

Step 1 findings:

- Everything needed is already stored. The review log (`ReviewLogEntry {key, at, grade}`, `src/lib/progress/schema.ts:42-48`) has a timestamp for every review of a card or point, and `ProgressStore.listReviewLog()` and `listRecords()` exist (`src/lib/progress/store.ts`). No IndexedDB or `schemaVersion` change is needed.
- Day arithmetic exists and must be reused: `dayKey(at, timeZone?)`, `startOfNextDay(at, timeZone?)`, `nextDayKey`, `daysBetween` (`src/lib/time/day.ts`). AGENTS.md warns that `nextDayKey(dayKey(at))` can differ from `dayKey(startOfNextDay(at))` when a zone skips a date (`Pacific/Apia`, 2011-12-30), so the streak walks days with `startOfNextDay`.
- The queues exist and already answer "what is due": `buildQueue` (`src/lib/flashcards/queue.ts`, `card:` keys, 10 new a day) and `buildPointQueue` (`src/lib/grammar/queue.ts`, `point:` keys, 5 new a day). Both take `now` and an optional `timeZone`.
- "New" means a missing record, a `null` schedule or `state` 0 (`src/lib/scheduling/queue.ts:5,52`). "Started" in this plan uses the same test, inverted.
- Cards per deck: `cardsForDeck` gives two cards per word (`src/lib/flashcards/cards.ts:31-33`). Decks per level: `decksForLevel`, with `deckSlug` for the study route (`src/lib/flashcards/decks.ts`). The study route is `/flashcards/[deck]/study`; the level grammar queue is `/grammar/practice`.
- The home page is static: title, the `LEVELS` `<ul>`, and Flashcards, Grammar and Settings links (`src/routes/+page.svelte`). It reads no store today.
- Existing home tests constrain the markup (`e2e/home.spec.ts`):
  - `getByRole('listitem')` must equal the four levels exactly (`e2e/home.spec.ts:31`), so the dashboard adds no `<li>`.
  - `getByRole('link', { name: 'Flashcards' })`, `'Grammar'` and `'Settings'` match by case-insensitive substring and must stay unique (Playwright strict mode). So no new link may contain those words: continue links are named "Study N cards" and "Practise N points", and the no-level message must not contain a second Settings link.
- A first-time visitor has no level and no log, so the page must render with an empty store.
- `page.clock.install` plus `fastForward` plus `reload` already works in `e2e/settings.spec.ts:74-92`, so e2e can step across days.
- `playwright.config.ts` sets no `timezoneId`, so the browser uses the host zone; Cycle 4 pins one.
- The gender drill writes no progress and no log (AGENTS.md), so it does not extend the streak.

Unverified assumptions:

- That `Intl` in the Node used by Vitest knows `Pacific/Apia` skipped 2011-12-30. The existing day tests in `src/lib/time/day.test.ts` use it (to confirm in Cycle 1 by running the new test red then green).
- That `page.clock.fastForward` across local midnight moves `Date.now()` for the app after a reload, as in `settings.spec.ts`. Cycle 4 is the spike.

## Decisions

1. **Streak scope:** global. A review of any card or point, at any level, counts. It shows before a level is chosen. Chosen by the user.
2. **Streak rule:** consecutive local calendar days with at least one log entry. If today has a review the streak is counted back from today; if not but yesterday has one, it is counted back from yesterday (the streak is still alive until the day ends); otherwise 0. Rationale: a streak that drops to 0 every morning would read as broken.
3. **Day stepping:** over the sorted distinct review days, two days are consecutive when `dayKey(startOfNextDay(any instant of the earlier day)) === the later day`; not `nextDayKey`, so a skipped calendar date does not break the streak. The last review day `L` is alive when `L === today` or the day after `L` (by the same step) is today.
4. **Future entries:** entries whose local day key is after today's (the device clock moved back) are ignored; `YYYY-MM-DD` keys compare as text. An entry later today still counts as today. Rationale: otherwise the streak could exceed the real number of days, without dropping today's own reviews.
5. **Progress metric:** started versus total, for the stored level only (user's choice). Cards total is two per word (both directions, matching the queue); points total is the points at the level. "Started" is a record with a readable schedule whose `state` is not 0. Suspended cards still count as started and as total.
6. **Due counts:** the length of the same queue the study pages build, so the home count equals what the learner will see: due items plus the new items still allowed today. Flashcards are built across all of the level's decks (`NEW_CARDS_PER_DAY` applies per day, not per deck). Labelled "to study" rather than "due" in text, since it includes new items.
7. **Continue links** (user's choice): one per module when its count is above 0. Grammar: `/grammar/practice`, named with the level count. Flashcards: the study page of the first deck in content order whose own queue is non-empty, named with that deck's own count ("Study 2 cards"), so the number always matches the page it opens; the level total shows as plain text ("Flashcards: 12 to study"). At 0, text "Nothing to study" / "Nothing to practise" and no link.
8. **No level:** streak still shows; progress and counts are replaced by one sentence telling the learner to choose a level. The sentence is not a link, because the page already has the Settings link and the home test needs it unique.
9. **No list markup:** the dashboard uses headings, paragraphs and `data-testid`, never `<li>`.
10. **Link names:** "Study 6 cards", "Practise 2 points" (singular "1 card", "1 point"), so existing substring-based home tests keep one match each.
11. **Streak text:** "Streak: 0 days", "Streak: 1 day", "Streak: N days".
12. **Where code lives:** pure functions in `src/lib/stats/` (`streak.ts`, `progress.ts`, `due.ts`), each with a colocated test; the page only reads the store in `onMount` and calls them. Time comes from `systemClock` in the page and an explicit `now` and `timeZone` in tests. The dashboard renders only after loading (a `loaded` flag, as in `grammar/practice/+page.svelte`) and carries `data-testid="dashboard"`; every e2e assertion of a zero, a default or an absence follows a positive assertion that the dashboard has loaded.
13. **Out of scope:** longest streak, daily goal, per-deck or per-point detail, mature-card counts, charts, per-day history views, a streak freeze. No validator or store change.
14. **Store errors:** the page shows the same "Progress storage is unavailable" alert as the other pages, in place of the dashboard; the static links stay. Like the other pages, this path has no test.
15. **Time zone:** days are computed in the device's current zone, so travelling can merge or split past days. Documented, not handled.

## Cycles (one commit each, suite green at every commit)

1. **Streak (unit red).** `src/lib/stats/streak.test.ts`, then `streak.ts` with `currentStreak(log, now, timeZone?)`. One test per commit step, tables where cheap, all with an explicit zone:
   - empty log is 0; one review today is 1; reviews today and yesterday is 2; several reviews on one day count once;
   - yesterday only is 1 (alive); two days ago only is 0 (missed a day); today plus three days ago is 1 (a gap resets);
   - a review at 23:30 and one at 00:30 local the next day are two days (the day boundary is local, `Europe/Berlin` and `America/Los_Angeles`);
   - spring-forward and autumn-back days each count as one day;
   - `Pacific/Apia` reviews on 2011-12-29 and 2011-12-31 are 2 (the missing date does not break it);
   - an entry tomorrow alone is 0; an entry later today counts as today (Decision 4).
   - Change: drop entries whose day key is after today's, group by `dayKey` keeping any one instant per day, check aliveness and step back with `dayKey(startOfNextDay(...))` (Decision 3).
   - Files: `src/lib/stats/streak.ts`, `src/lib/stats/streak.test.ts`.

2. **Level progress (unit red).** `levelProgress({ content, level, records })` returns `{ cards: { started, total }, points: { started, total } }`.
   - Tests: no records is `0 / total`; a card record with a graded schedule counts; state 0, a `null`-like unreadable schedule and a missing record do not; both directions of one word count as two cards; a suspended started card still counts; records of another level's items are ignored; a card and a point with the same id are separate keys.
   - Files: `src/lib/stats/progress.ts`, `progress.test.ts`.

3. **Study counts and continue deck (unit red).** `studyCounts({ content, level, records, log, now, timeZone })` returns `{ cards, points, firstDeck: { deck, cards } | undefined }`.
   - Tests: nothing stored gives all new items capped by the daily limits (10 cards, 5 points); a due card is counted and a not-yet-due one is not; today's first reviews reduce the new allowance; `firstDeck` is the first deck in content order with a non-empty queue, with that deck's own count, and `undefined` when none; with two decks where only the second has a due card, the first deck's count (new cards only) differs from the level total and each is reported correctly; points count equals `buildPointQueue(...).length`; a level with no decks or points gives 0 and `undefined`.
   - Files: `src/lib/stats/due.ts`, `due.test.ts`.

4. **Home streak (e2e red).** `e2e/home.spec.ts`, in a `describe` with `test.use({ timezoneId: 'Europe/Berlin' })` and `page.clock.install` at `2026-06-01T10:00:00Z` (a non-DST-change window, so 24 h steps land on the next local day). Steps: a fresh visit waits for the dashboard, then shows "Streak: 0 days". One grammar review (`/grammar/e2e-haben/practice`, answer `habe`, wait for the `feedback` test id to read "Correct" before leaving), then home shows "Streak: 1 day"; `fastForward` 24 hours, reload: still "Streak: 1 day" (alive); review again (wait for "Correct"), home shows "Streak: 2 days"; `fastForward` 48 hours, reload, wait for the dashboard: "Streak: 0 days". Spike note: confirms the clock assumption above.
   - Change: home page reads the log in `onMount` and shows the streak once loaded; error alert on store failure.
   - Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

5. **Progress and study counts for the chosen level (e2e red).** With level A1 chosen on the e2e fixtures (3 words, so 6 cards; 2 grammar points): home shows "Flashcards: 0 of 6 cards started, 6 to study" and "Grammar: 0 of 2 points started, 2 to study", and the links "Study 6 cards" (href `/flashcards/a1-food/study`) and "Practise 2 points" (href `/grammar/practice`). After one right answer to `e2e-haben` (wait for "Correct") the grammar line reads "1 of 2 points started" and the link reads "Practise 1 point" (singular wording). `haben` leaves the count because after one Good it is due in 10 minutes and no longer new (`src/lib/scheduling/queue.ts:52`); the unit test in Cycle 3 pins that rule, and this e2e assertion is its UI check.
   - Change: the page calls `levelProgress` and `studyCounts`.
   - Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

6a. **Nothing to practise (e2e).** Level A1: answer both points to graduation (haben right twice; sein typed right, choice right; wait for "Correct" each time), reload home, wait for the dashboard and a positive anchor (the "Study 6 cards" link), then assert "Nothing to practise" and no "Practise" link. Marked a guard if Cycle 5's page already renders the zero branch as `{#if count > 0}...{:else}Nothing to practise`; otherwise red.
   - Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

6b. **No level (e2e red).** With no level chosen: wait for the dashboard, then the streak shows, there are no progress lines or continue links, one message "Choose a level to see your progress" appears, and `getByRole('link', { name: 'Settings' })` still resolves to a single link.
   - Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

7. **Docs.** `AGENTS.md` "Dashboard" section: streak rule and why `startOfNextDay` stepping, started and total definitions, counts equal the queues, the flashcards link counts its own deck, the no-`<li>` and link-name constraints on `e2e/home.spec.ts`, store read only in `onMount`, the gender drill does not extend the streak, and days follow the device's current zone.
   - Files: `AGENTS.md`.

8. **Determinism rerun (guard).** `e2e/home.spec.ts` and the new unit tests 10×; fix any flake in its own commit.

9. **Final verify (guard).** `npm run verify` exits 0; record the result in Deviations.

## Tests touched by user-visible text

- `e2e/home.spec.ts`: the four-item `listitem` assertion (line 31), and the link-name lookups for Settings, Flashcards and Grammar (lines 6, 14 and 22). They must pass unchanged; Cycles 4 to 6b add tests to the same file.
- `e2e/settings.spec.ts`, `e2e/flashcards.spec.ts`, `e2e/grammar.spec.ts`: used to choose a level and to review; unchanged.
- `src/lib/time/day.test.ts`: the zone cases the streak tests copy; unchanged.

## Deviations

- Cycle 1 (d0ee961): two test dates were wrong as first written (LA entries fell on one local day; an Apia instant crossed into 2012). Fixed in the same commit before it landed; the rule in the plan is unchanged.
- Cycle 2 (775c884): `NEW_STATE` is now exported from `scheduling/queue.ts` so `stats/progress.ts` reuses it instead of redefining it.
- Cycle 4 (584b59c): the unverified assumption that `page.clock` persists across `page.goto` held: the streak e2e passes 10 of 10 with navigations after `install`.
- Cycle 6a (d538d76): a guard as planned (cycle 5 already renders the zero branch). Its first commit (7686628) went in with a type error in the e2e file because the gate pipe hid the failure; amended before any further work, so no broken commit remains.
- Cycle 8: `src/lib/stats` unit tests 10 of 10 runs (33 tests each); `e2e/home.spec.ts` 90 of 90 (9 tests x 10).
- Cycle 9: `npm run verify` exits 0 (297 unit tests, 44 e2e).
- Cycle 3 (audit follow-up): the planned case where the first deck differs from the level total was not pinned. Added a test for it and renamed the misnamed test to say it skips an empty first deck. Test-only, in the commit after 609300d.
- Cycle 9: `npm run verify` re-run green after that commit (298 unit tests, 44 e2e).
