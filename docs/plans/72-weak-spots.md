# Plan 72: Weak spots

## Problem

`docs/todo.md` item 9: "Mistakes and weak spots. List often-missed words and grammar points, with a session to practise them. The review log already has the grades."

What the code does now:

- A log entry is a key, a time and a grade (`src/lib/progress/schema.ts:49-53`); card keys are `card:<id>:<direction>`, point keys `point:<id>` (`schema.ts:9-20`). Nothing reads the grades back: home uses the log for the streak and the daily counts only (`src/routes/+page.svelte:45`, `:50-58`).
- A wrong typed or word-order answer is logged as Again on Next, and as Good on "I was right" (`src/lib/grammar/GapExercise.svelte:47-60`, `:111-112`; `src/lib/flashcards/CardExercise.svelte:111-114`, `:161-165`).
- `buildReviewQueue` already makes every card and point of every level into one `ReviewItem` list (`src/lib/review/queue.ts:21-28`).
- `CardExercise` saves only through the `grade`, `suspend` and `markKnown` it is given (`CardExercise.svelte:21-40`), and `GapExercise` only through `grade` (`GapExercise.svelte:28-32`), so both can run a session that writes nothing. `CardExercise` always draws Suspend before an answer is marked (`CardExercise.svelte:207-209`).
- `answer()` sends an item to the back of the queue when its next due time is within 20 minutes of now, and drops it otherwise (`src/lib/study/session.ts:28-41`).
- `createStudySession` already loads the store, hands `queueFor` the records, log and time (`src/lib/study/study-session.svelte.ts:25-32`, `:85-95`), takes the grading function as `review` (`:34-40`), leaves `suspend` and `markKnown` optional, and ignores a second grade until `advance()` (`:134-153`, `:207-211`). A session with no `kind` has no allowance. `/review` is such a page (`src/routes/review/+page.svelte:16-24`).
- The app is served from one fallback page (`vite.config.ts:8`, `src/lib/offline/cache.ts:1-2`), so a new route needs no hosting or offline change.

## Decisions

Answered by the user:

- **What is a weak spot?** A card or grammar point graded Again at least twice in the last 30 days. Days are counted with `day.ts`.
- **What does the practice session write?** Nothing: no schedule, no log entry, no streak.

Settled by me (override at approval):

- **"Last 30 days":** today and the 29 days before it, on the device's calendar. A miss dated after today (the device clock was once ahead) is ignored, as the streak does (`src/lib/stats/streak.ts:22`).
- **Scope:** every level, words (cards) and grammar points, as the review session does. No level needs to be chosen.
- **Unit:** the card, so a word weak in two directions has two rows. The row shows `front → back`, which says the direction.
- **Left out:** suspended cards, keys no longer in the content, and any other kind of log key (plan 73 adds `gender:` keys).
- **Order:** most misses first, then the latest miss, then content order. The session takes the same order. Known limit: the two directions of a word can follow each other; the list above has shown both anyway.
- **All of them at once:** the list and the session are not capped.
- **The list shows answers.** Listing the missed words is the point of it.
- **Practice flow:** Again sends the item to the back of the queue; anything else drops it. A repeated point moves on to its next sentence, as in a normal session.
- **No Suspend or "I know this" in practice:** both write.
- **Built on `createStudySession`:** the page passes a `review` that saves nothing, so repeats, double presses and store errors behave as on the other study pages. It also loads the scheduler, which it does not use.
- **Where the code goes:** `src/lib/review/weak-spots.ts`, beside the queue it builds on.
- **Known limit:** practice leaves the stored review count alone, so each practice starts a point on the same sentence, and the next real review of that point shows a sentence just practised.
- **End of session:** the existing `SessionDone`, with its "N reviewed" and grade counts.
- **No link from the finished screen back to the list** (review finding rejected): "Back to home" is enough for now, and home links to the list.
- **Where:** `/weak-spots`, heading and title "Weak spots". The list and the session are one page.
- **Home link:** "1 weak spot" / "N weak spots", only when there is at least one, straight after the review link. The name avoids "Study" and "Practise", which `e2e/home.spec.ts:136` and `:167` match.
- **No pass or fail:** practice never takes an item off the list; it leaves when fewer than two Agains are within 30 days.

## Cycles (one commit each, suite green at every commit)

1. **Share the item list (refactor).** Extract `reviewItems(content)` from `buildReviewQueue` (`src/lib/review/queue.ts:21-27`). Guarded by `src/lib/review/queue.test.ts`. Files: `review/queue.ts`.

2. **Find the weak spots.** New `src/lib/review/weak-spots.test.ts`, with an explicit time zone: two Agains make a weak spot and one does not; a miss 29 days ago counts and one 30 days ago does not; a miss dated tomorrow does not count; Good, Hard and Easy do not count; suspended cards, unknown keys and `gender:x` keys are left out; the order is by misses, then latest miss, then content order. Change: `weakSpots({ content, records, log, now, timeZone = runtimeTimeZone() })` returning `(ReviewItem & { misses: number })[]`, flat so that each has the top-level `key` a session needs. It drops every grade but Again before any `dayKey` call, and passes the zone down (`docs/agents/progress-and-marking.md`). Files: `review/weak-spots.ts`, `review/weak-spots.test.ts`.

3. **Grade without saving.** `weak-spots.test.ts`, through `createStudySession` with a real store on `fake-indexeddb` (as in `study-session.test.ts:14-22`): Again sends the item to the back; Hard, Good and Easy drop it; the returned `reps` is one higher than the one given; `listRecords()` and `listReviewLog()` are unchanged. Change: `practiceReview({ grade, now, reps })` in `weak-spots.ts`, giving `{ dueAt: grade === 'again' ? now : Infinity, reps: reps + 1 }`; reword the hook's comments that say `review` and `grade` save (`study-session.svelte.ts:33`, `:133`). Files: `review/weak-spots.ts`, `review/weak-spots.test.ts`, `study/study-session.svelte.ts`.

4. **The list page.** New `e2e/weak-spots.spec.ts`. In `e2e/seed.ts`, `importMisses(page, keys, { level })` installs `page.clock` at `SEED_TIME` (as `useUpAllowance` does, `seed.ts:19`), so that the seeded misses are within 30 days, and imports a version 2 export with one Again per listed key; its comment says it installs the clock. Red: `card:e2e-brot:de-en` three times and `point:e2e-haben` twice give a "Words" row "das Brot → bread, missed 3 times" and a "Grammar points" row linking to `/grammar/e2e-haben`; with nothing stored it shows "No weak spots". Change: `src/routes/weak-spots/+page.svelte` with a first "Back to home" link, the title and the empty state, built on `createStudySession` with no `kind`, `queueFor` calling `weakSpots` and no `suspend` or `markKnown`; before practice it lists `study.session.queue` under the two headings (`role="list"` where unmarked, point links in `.tiles` so they are 44px high). Add the row to `e2e/pages.ts` (loaded: "No weak spots"), a guard under the axe and layout loops. Add `src/routes/weak-spots/` to the study row of the area table in `AGENTS.md` and run `npm run format`, since lint checks that file. Files: the page, `e2e/weak-spots.spec.ts`, `e2e/seed.ts`, `e2e/pages.ts`, `AGENTS.md`.

5. **Home link.** `e2e/home.spec.ts`: after `importMisses` with two weak keys, "2 weak spots" links to `/weak-spots`; with no level stored it still shows. Guard: with nothing stored there is no such link. Change: the home page counts `weakSpots(...)` from the records and log it already loads. Files: `routes/+page.svelte`, `e2e/home.spec.ts`.

6. **Practise cards.** `weak-spots.spec.ts`: "Practise these" shows the Brot card with no Suspend button, and Reveal shows no "I know this". Change: a `practising` flag and, as in `/review`, `CardExercise` and `GapExercise` for the current item with `typed`, `listen` and the point review counts (from `storedReps`), and `SessionDone` when the queue is empty; `review` is `practiceReview` with the item's current count; annotate `reps` as `Record<string, number>`, since that callback reads it while `study` is still being declared (the type error it avoids is an unverified assumption). `CardExercise`'s `suspend` prop becomes optional and its button shows only when it is given. Files: `routes/weak-spots/+page.svelte`, `flashcards/CardExercise.svelte`, `e2e/weak-spots.spec.ts`.

7. **Guard: a whole practice.** `weak-spots.spec.ts` (cycle 6 and cycle 3 cover it): on the Brot card Reveal, Again moves to the haben gap; "habe", Check, Next brings the card back; Good ends with "3 reviewed". `reviewLogCount` is unchanged, the `records` store is still empty (a new `recordCount` helper beside `reviewLogCount`; the import seeds no records), and after a reload the list is as before. A second guard, since `e2e-haben` has one item and never repeats there: with `point:e2e-sein` seeded twice, a wrong answer to "Ich ___ müde." and Next shows "Du ___ mein Freund.", as `e2e/review.spec.ts` checks for `/review`. Fix only what these fail on. Files: `e2e/weak-spots.spec.ts`, `e2e/seed.ts`.

8. **Guards: accessibility and layout.** `a11y.spec.ts`: the filled list, a revealed card and gap feedback in practice, light and dark. `layout.spec.ts`: the filled list's links and "Practise these" are tap targets and nothing leaves the viewport at 320px; the home link is a tap target. Fix only what these fail on.

9. **Docs** (no test). `README.md`: usage, the pages list and the domain logic paragraph (`README.md:93`, `:95`). `docs/agents/study.md`: the weak-spot rule and that practice writes nothing. `docs/agents/ui.md`: home link order, that the weak-spot link spans all levels, and weak spots among the pages with "Back to home" first (`ui.md:47`). `docs/manual-checks.md`: add to "Home page speed on a phone" that the home page also counts weak spots from the whole log. Remove item 9 from `docs/todo.md`.

## Tests touched by user-visible text

No existing string changes, and no existing test needs editing for the new ones ("Weak spots", "Practise these", "No weak spots", "N weak spots"). `e2e/home.spec.ts:136` and `:167` assert no link matching "Study" or "Practise" on home; the new home link matches neither.

## Deviations
