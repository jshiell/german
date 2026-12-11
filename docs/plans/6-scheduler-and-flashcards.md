# Plan 6: Scheduler and flashcards (module 5 of plan 1)

Implements module 5 of `docs/plans/1-german-review-site.md`: a `Scheduler` over `ts-fsrs`, a queue builder, a deck browser by level and topic, reveal-and-grade and typed modes in both directions, a gender drill, suspend, and a session summary. Files: `src/lib/scheduling/*`, `src/lib/flashcards/*`, `src/routes/flashcards/*`.

## Problem

Plan 1 module 5 lists the failing tests in order: scheduler wrapper (Good gives a later due date than Again at a fixed clock), queue builder (new-card limit, due first), study page e2e (cards in the store, grading persists a review and advances), then English→German typed mode, then the gender drill. Modules 1–4 provide everything it consumes: `virtual:content` decks, the `ProgressStore` (`saveReview`, `listRecords`, `listReviewLog`, `getLevel`), `mark`/`markChoice`, and `Clock`/`dayKey`.

Step 1 findings:

- No `src/lib/scheduling`, `src/lib/flashcards` or `src/routes/flashcards` exists. `ts-fsrs` is not a dependency.
- `ProgressRecord.schedule` is `z.record(z.string(), z.json())` (`src/lib/progress/schema.ts`). Nothing in the app writes it yet, but an import can: `e2e/settings.spec.ts` imports `schedule: { due: '2026-01-02T00:00:00.000Z' }`. So the app must treat any unrecognised schedule as new. With that rule, defining the contents now needs no IndexedDB or `schemaVersion` bump (AGENTS.md Progress rule); Cycle 2 pins it.
- `e2e/deep-link.spec.ts` uses `/flashcards/a1-food` as its "Page not found" path. A `/flashcards/[deck]` route makes that URL valid, so the test moves to a path that stays 404.
- `e2e/home.spec.ts` pins `getByRole('listitem')` to `['A1','A2','B1','B2']`, so a new home link must sit outside the `<ul>`.
- `e2e/content/levels.json` is `{ "released": [] }` and `selectReviewed` (`src/lib/content/reviewed.ts`) keeps decks of unreleased levels, dropping only unreviewed words. Filtering decks by `released` would hide the whole e2e fixture, so module 5 does not filter by `released`.
- The e2e fixture `e2e/content/a1/words/food.json` has one word (`e2e-brot`). No test pins its count (grep over `src`, `e2e`, `scripts`). The study e2e grows it to three words: two nouns and a verb, so six cards.
- `mark` ignores articles (AGENTS.md), so the typed noun rule lives in the flashcards caller.
- `error(404)` can only be thrown from a `load`, not a component, so the deck routes need a `+page.ts`.

Verified by running spikes in the session scratchpad (`ts-fsrs` 6.0.1, Node 26; not committed):

- `await DefaultScheduler(options?)` returns a scheduler with `newCard({now})`, `review({card, grade, now})` → `{card, revlog}` and `preview`. There is no top-level `newCard` (plan 1's note was wrong); `createEmptyCard` is deprecated.
- The default version is FSRS-7 (34 weights, Good on a new card about 4.8 days). `DefaultScheduler({version: 'FSRS-6'})` gives 21 weights and learning steps `1m`, `10m`: new card Again → +1 min, Hard → +5.5 min, Good → +10 min (Learning), Easy → +8 days (Review). Fuzz is off, so results are deterministic.
- A second Good five seconds after the first (card still Learning) graduates it: state Review, due +2 days. So a new card needs two Goods to leave a session, or one Easy.
- Card fields: `stability, difficulty, state, scheduleStatus, dueAt: Date, lastReviewAt: Date | null, cardId (random uuid), reps, lapses, scheduledDays, learningStep`. A JSON round-tripped card is rejected with `SRSSchemaError: Expected valid Date fields`; reviving `dueAt` and `lastReviewAt` to `Date` fixes it.
- `Rating = {Manual:0, Again:1, Hard:2, Good:3, Easy:4}`, `State = {New:0, Learning:1, Review:2, Relearning:3}`: plain objects, no reverse lookup.
- `crypto.randomUUID` exists on Node 26.

Unverified assumptions (each resolved in the cycle named):

- That `ts-fsrs` and its async factory bundle and run in the browser build: Cycle 1 runs `npm run build` and imports the scheduler from a route-reachable module in Cycle 15; the e2e proves it in Cycle 20. (`randomUUID` is secure-context only in browsers; localhost and HTTPS qualify. Unverified for a plain-HTTP host.)
- That Vite's build target supports top-level await: not relied on (Decision 4).

## Decisions

1. **Scope (user-approved):** one plan for the whole module. Order: scheduler, cards, queue, session, persistence, then pages (reveal-and-grade first), then typed mode, suspend and the gender drill as separate commits.
2. **Typed nouns (user-approved):** English→German typed answers for nouns accept `der Tisch` or `Tisch`; verbs, adjectives, adverbs, phrases and other accept the lemma only. `mark` is called with both variants for a noun. Typed mode is offered on `en-de` cards only.
3. **Typed grading (user-approved):** automatic. `correct` and `accepted-with-note` grade Good; `wrong` grades Again. Reveal mode lets the learner pick Again, Hard, Good or Easy.
4. **ts-fsrs and the scheduler:** exact `6.0.1` in `devDependencies`. `createScheduler(): Promise<Scheduler>` wraps `await DefaultScheduler({ version: 'FSRS-6' })` (learning steps apply; a stored card's meaning cannot shift with a library default). Pages create it in `onMount` and pass it in; no top-level await.
5. **New means empty:** a card with no record, or whose stored `schedule` does not parse, is new. `parseSchedule(json): Card | null` returns `null` for new and needs no scheduler or clock. Only `grade(scheduler, schedule | null, grade, now)` creates a library card (`newCard`) when needed. Suspending a new card stores `schedule: {}`.
6. **Stored schedule:** the FSRS card as JSON, with `dueAt` and `lastReviewAt` as ISO strings (or null). The Zod schema checks required fields and tolerates unknown keys, so a future `ts-fsrs` field does not reset every card. No IndexedDB or `schemaVersion` bump.
7. **Cards:** each word yields two cards, `de-en` and `en-de`, with separate records (`card:<wordId>:<direction>`). Order in a deck: all `de-en` in deck order, then all `en-de`, so a word's answer is not revealed by its sibling.
8. **New-card limit:** `NEW_CARDS_PER_DAY = 10`, a constant, no settings UI. The limit counts cards.
9. **Queue order:** due cards (`dueAt <= now`) by `dueAt` ascending, then new cards in deck order up to the remaining allowance. Suspended cards are skipped. A queue is per deck, so only cards of words in that deck appear.
10. **New today:** derived from the review log, counting only `card:` keys: a key counts as introduced today when its earliest log entry has `dayKey(at) === dayKey(now)`. Remaining allowance is the limit minus that count. No storage change; module 6's `point:` keys do not eat the allowance.
11. **In-session repeats:** after grading, a card whose new due time is within `SESSION_REPEAT_WINDOW_MS` (20 minutes) is re-appended to the end of the session queue and shown again straight away, without waiting for its due time (user-approved: no timer, deterministic e2e). Otherwise it leaves the session.
12. **Gender drill:** unscheduled practice over noun cards in the deck, `der`/`die`/`das` buttons, marked with `markChoice`. It takes no store, writes no records and no log. A scheduled drill would need a new `direction` value, which bumps both version numbers.
13. **Suspend:** suspending a card with no record creates one with `schedule: {}` and `suspended: true`; unsuspend flips the flag and keeps the schedule. The deck overview lists suspended cards with an Unsuspend button; the study page has a Suspend button on the current card.
14. **Routes (user-approved):** `/flashcards` (decks of the stored level from `store.getLevel()`; with no level, a link to Settings); `/flashcards/[deck]` an overview with links to Study and Gender drill and the Suspended list; `/flashcards/[deck]/study`; `/flashcards/[deck]/gender`. The deck param is `<level lowercase>-<topic>` (`a1-food`), topic URL-encoded. A `+page.ts` `load` throws `error(404)` only when no deck in `virtual:content` matches the slug; there is no `released` filter in this module.
15. **Study page states:** an empty queue at load shows "Nothing to study"; finishing a session shows the summary (reviewed count and per-grade counts).
16. **Deep-link test:** `e2e/deep-link.spec.ts` moves from `/flashcards/a1-food` to `/nope/a1-food` in the cycle that adds the route.
17. **Home link:** a Flashcards link outside the `<ul>`, using `resolve('/flashcards')`.
18. **Time:** scheduling code takes `now: number` (or a `Clock`); pages use `systemClock`. No `Date.now()`/`new Date()` for scheduling, other than `new Date(now)` of an injected value.
19. **Seeding the e2e store:** the e2e sets the level through the Settings page radio, the same path a learner uses; reviews persist through real IndexedDB.
20. **Tests compare `dueAt` and `state`, not whole schedules**, because `cardId` is a random uuid.

## Cycles (one commit each, suite green at every commit)

Run `npm run format`, then `npm run lint && npm run check && npm test` before every commit. Cycles 15 onwards also run `npm run verify` (validate-content and e2e). Cycle 18 changes only content and runs `validate-content` and `test:e2e`. Async and e2e tests are rerun 10× (Cycle 27). Tests are tables where cases share a shape.

Accepted-with-note feedback is covered by unit tests (Cycles 11 and 12) only; the fixture has no umlaut word, so no e2e case. Rejected reviewer suggestion: none; all findings accepted.

1. **Scheduler: Good is later than Again.**
   - Failing test (`src/lib/scheduling/scheduler.test.ts`): `createScheduler()`; at a fixed `now`, `grade(scheduler, null, 'good', now).dueAt` is later than the `again` result; `good` on new is `now + 10 min` (FSRS-6 pinned); grades map to the library ratings; a second `good` five seconds later has `state` Review.
   - Change: `npm install --save-dev --save-exact ts-fsrs@6.0.1` (cache via `npm_config_cache=<scratch>`), `createScheduler`, `grade`. Also run `npm run build` to catch bundling.
   - Files: `package.json`, `package-lock.json`, `src/lib/scheduling/scheduler.ts`, `scheduler.test.ts`.

2. **Schedule JSON round trip.**
   - Failing test (`schedule.test.ts`): a graded schedule survives `JSON.parse(JSON.stringify(serialiseSchedule(...)))` and `parseSchedule`, then grades again; `undefined`, `{}`, `{ dueAt: 'x' }` and `{ due: '2026-01-02T00:00:00.000Z' }` give `null`; an extra unknown key is tolerated; a record with a serialised schedule saved to a fake-indexeddb store (unique db name) reads back and parses.
   - Change: Zod schedule schema with date revival; serialiser.
   - Files: `src/lib/scheduling/schedule.ts`, `schedule.test.ts`.

3. **Cards from decks, in order.**
   - Failing test (`src/lib/flashcards/cards.test.ts`): two noun words give cards ordered `de-en` for both words then `en-de` for both; keys are `card:<id>:<direction>`; `de-en` front is the lemma with article for nouns, back the gloss; `en-de` front the gloss, back the lemma with article.
   - Change: `cardsForDeck(deck)`.
   - Files: `src/lib/flashcards/cards.ts`, `cards.test.ts`.

4. **Queue: due before new, due ordered by `dueAt`.**
   - Failing test (`queue.test.ts`): three due cards come out earliest first, then new cards in deck order; a card due in the future is absent.
   - Change: `buildQueue({cards, records, log, now, timeZone})`.
   - Files: `src/lib/flashcards/queue.ts`, `queue.test.ts`.

5. **Queue: new-card limit counts today's introductions.**
   - Failing test: with 12 new cards, 10 are queued; with 4 first-reviewed today in the log, 6; first reviews yesterday (explicit `timeZone`) do not count; a card reviewed today but first seen yesterday does not count; a `point:` key in the log does not count.
   - Change: new-today from the earliest `card:` log entry per key.
   - Files: `queue.ts`, `queue.test.ts`.

6. **Queue: suspended skipped; unparseable is new.**
   - Failing test: a suspended record is absent whether due or new.
   - Guard in the same commit: a record with a garbage schedule is queued as new (already covered by Cycles 2 and 4).
   - Change: filter suspended.
   - Files: `queue.ts`, `queue.test.ts`.

7. **Session: grading advances and re-appends short intervals.**
   - Failing test (`session.test.ts`): grading the head card Good on a new card (due +10 min) re-appends it; Easy (+8 days) removes it; the order of the rest is kept.
   - Change: pure session state: `start`, `current`, `answer(grade, nextDueAt, now)`.
   - Files: `src/lib/flashcards/session.ts`, `session.test.ts`.

8. **Session: summary counts.**
   - Failing test: after a mixed run the summary has `reviewed`, per-grade counts and `done: true` when empty.
   - Change: summary in session state.
   - Files: `session.ts`, `session.test.ts`.

9. **Persist a review.**
   - Failing test (`review.test.ts`, fake-indexeddb): `reviewCard({scheduler, store, card, grade, now})` writes a record whose schedule parses and a log entry `{key, at: now, grade}` in one `saveReview`; a second review updates the same record.
   - Guard in the same commit: an existing `suspended` flag is kept.
   - Change: `reviewCard`.
   - Files: `src/lib/flashcards/review.ts`, `review.test.ts`.

10. **Suspend and unsuspend.**
    - Failing test: suspending a card with no record creates a record with `schedule: {}` and `suspended: true`; unsuspend keeps an existing schedule and clears the flag; `listSuspended(records, cards)` returns the cards.
    - Change: `setSuspended`, `listSuspended`.
    - Files: `review.ts`, `review.test.ts`.

11. **Typed answer marking.**
    - Failing test (`typed.test.ts`): noun `Tisch` accepts `der Tisch` and `Tisch`, rejects `die Tisch` and `tisch`; a verb accepts the lemma only; `Tuer` for `Tür` is `accepted-with-note` and grades Good; `wrong` grades Again; `typedAvailable(card)` is true for `en-de` and false for `de-en`.
    - Change: `markTyped(card, answer)`, `autoGrade(result)`, `typedAvailable`.
    - Files: `src/lib/flashcards/typed.ts`, `typed.test.ts`.

12. **Rule text for noted answers.**
    - Failing test (`rule-text.test.ts`): each `MarkingRule` maps to its note (for example `ue-for-ü` → "ue for ü"); the table covers every rule.
    - Change: `ruleText(rule)`.
    - Files: `src/lib/flashcards/rule-text.ts`, `rule-text.test.ts`.

13. **Gender drill logic.**
    - Failing test (`gender.test.ts`): one prompt per noun word, noun cards only; `checkGender(prompt, 'das')` is correct for `Brot`, a wrong choice reports the expected article; a deck with no nouns gives no prompts.
    - Change: `genderPrompts(deck)`, `checkGender`.
    - Files: `src/lib/flashcards/gender.ts`, `gender.test.ts`.

14. **Deck lookup.**
    - Failing test (`decks.test.ts`): `deckSlug` gives `a1-food`; a topic with a space is encoded; `findDeck(content, 'a1-food')` finds it; an unknown slug is `undefined`; `decksForLevel(content, 'A1')` lists decks.
    - Change: helpers.
    - Files: `src/lib/flashcards/decks.ts`, `decks.test.ts`.

15. **Deck browser and deep-link test.**
    - Failing test (e2e `flashcards.spec.ts`): with the level set to A1 in Settings, `/flashcards` lists `food` and its link opens `/flashcards/a1-food`; with no stored level it shows a link to Settings. `e2e/deep-link.spec.ts` moves its path to `/nope/a1-food` in this commit.
    - Change: `src/routes/flashcards/+page.svelte`; a placeholder `[deck]/+page.svelte`.    - Files: routes, `e2e/flashcards.spec.ts`, `e2e/deep-link.spec.ts`.

16. **Deck overview and 404.**
    - Failing test (e2e): `/flashcards/a1-food` shows the deck title with Study and Gender drill links; `/flashcards/zz-nope` shows "Page not found".
    - Change: `[deck]/+page.ts` load (`findDeck`, `error(404)`), overview page.
    - Files: `src/routes/flashcards/[deck]/+page.ts`, `+page.svelte`, `flashcards.spec.ts`.

17. **Home link.**
    - Failing test: `home.spec.ts` asserts a Flashcards link goes to `/flashcards`.
    - Guard in the same commit: the `<ul>` still has four items (existing assertion).
    - Change: link outside the `<ul>`.
    - Files: `src/routes/+page.svelte`, `e2e/home.spec.ts`.

18. **Fixture words.**
    - Test: `validate-content` and `test:e2e` stay green (guard; no new test). Extend `e2e/content/a1/words/food.json` with `e2e-milch` (die Milch, "milk") and `e2e-trinken` (verb, "to drink"): three words, six cards.
    - Files: `e2e/content/a1/words/food.json`.

19. **Study page: front and reveal.**
    - Failing test (e2e): level A1, `/flashcards/a1-food/study` shows the first card's front (`Brot`, `de-en`); Reveal shows the back ("bread").
    - Change: study page with scheduler created in `onMount`, queue from the store, reveal.
    - Files: `src/routes/flashcards/[deck]/study/+page.svelte`, `flashcards.spec.ts`.

20. **Study page: grading persists and advances.**
    - Failing test (e2e): Reveal then Easy on the first card shows the next card; after reload the first card is absent from the queue.
    - Change: grade buttons, `reviewCard`, session advance. This proves the ts-fsrs browser bundle.
    - Files: study page, `flashcards.spec.ts`.

21. **Study page: summary.**
    - Failing test (e2e): grading all six cards Easy shows the summary with 6 reviewed; separately, one new card graded Good twice leaves the session (the second Good graduates it; spiked in Problem).
    - Change: summary view.
    - Files: study page, `flashcards.spec.ts`.

22. **Study page: nothing to study.**
    - Failing test (e2e): reloading after the session shows "Nothing to study".
    - Change: empty-queue state.
    - Files: study page, `flashcards.spec.ts`.

23. **Study page: Again repeats in session.**
    - Guard (already wired by Cycle 20's re-append): Again on the first card shows it again after the others, and a Good on a new card shows it again once.
    - Files: `flashcards.spec.ts`.

24. **Study page: typed English→German mode.**
    - Failing test (e2e): on an `en-de` card, switching to Typed and entering `Brot` (or `das Brot`) shows correct and grades Good; a wrong answer shows the expected form and grades Again; the Typed switch is absent on `de-en` cards.
    - Change: mode toggle, input, `markTyped`, `autoGrade`, `ruleText`.
    - Files: study page, `flashcards.spec.ts`.

25. **Suspend and unsuspend.**
    - Failing test (e2e): Suspend on the current card removes it from the session and the next reload's queue; the deck overview lists it under Suspended; Unsuspend returns it.
    - Change: buttons, `setSuspended`, overview Suspended list.
    - Files: study page, overview page, `flashcards.spec.ts`.

26. **Gender drill page.**
    - Failing test (e2e): from the overview's Gender drill link, `Brot` is shown; `das` shows correct; `der` shows wrong with the expected article; the Settings page then shows no export reminder (no progress was written).
    - Change: gender route using `genderPrompts` and `checkGender`, no store.
    - Files: `src/routes/flashcards/[deck]/gender/+page.svelte`, `flashcards.spec.ts`.

27. **Determinism rerun.**
    - Guard: run `npm run test:e2e` and the async unit tests 10×; fix any flake in its own commit. No change if all pass.

28. **Docs.**
    - Change: `AGENTS.md` section: FSRS-6 pin and `createScheduler`, the schedule JSON shape and Date revival, new-means-empty, queue rules and new-today, route layout, the unscheduled gender drill, typed grading; update the `ts-fsrs` pin line.
    - Files: `AGENTS.md`.

29. **Final verify.**
    - Guard: `npm run verify` exits 0; record results.

## Tests touched by user-visible text

- `e2e/deep-link.spec.ts`: "Page not found" at `/flashcards/a1-food` (moves to `/nope/a1-food`, Cycle 15).
- `e2e/home.spec.ts`: the four-level `<ul>` and the Settings link; the new link must not change them (Cycle 17).
- `e2e/settings.spec.ts`: used to set the level and (Cycle 26) the export reminder; its text is unchanged.
- No unit test pins the e2e fixture's word count.

## Deviations

- Cycle 14: `deckSlug` returns the raw slug and the test pins a topic with a space unencoded, instead of an encoded slug. Kit's `resolve('/flashcards/[deck]', { deck })` encodes the parameter and `params.deck` arrives decoded, so encoding in `deckSlug` would double-encode.

- Cycle 19: the deck lookup and 404 moved from `[deck]/+page.ts` to `[deck]/+layout.ts` so the overview, study and gender pages share one load. Behaviour is unchanged.
- Cycle 25: added `removeCurrent(session)` to `session.ts` (with a unit test) to drop a suspended card from the live session without counting a grade. The plan listed no function for this.
- Cycle 19: the test expects the front `das Brot`, not `Brot`, because the German side carries the article (cycle 3, Decision 7).
- Cycle 21: the per-grade counts of Decision 15 were missing from the summary; added after the audit (see the follow-up commit).
- Cycle 27: 10 reruns of the full e2e suite (26 tests) and of the flashcards and scheduling unit tests (63 tests) all passed.
- Cycle 29: final `npm run verify` exit 0, 222 unit tests and 26 e2e tests.
