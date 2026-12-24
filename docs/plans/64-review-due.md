# Plan 64: Review everything due

Branch `plan-64-review-due`.

## Problem

`docs/todo.md:25`, feature 1: "Review everything due, across decks and levels." Home links to one deck at a time and every queue covers only the current level, so a learner who moves from A2 to B1 stops seeing their due A2 cards.

Confirmed in the code:

- Home offers one deck (`counts.firstDeck`) and the level's point practice (`src/routes/+page.svelte:105-124`).
- Both counts are limited to the stored level (`src/lib/stats/due.ts:43,60`), and are computed only when there is one (`src/routes/+page.svelte:43`).
- `queueWithin` already returns due entries of any mix, ordered by due time, then new ones up to `allowance`, skipping suspended ones (`src/lib/scheduling/queue.ts:61-83`). With `allowance: 0` it returns due entries only.
- The card screen lives inside the deck study page (`src/routes/flashcards/[deck]/study/+page.svelte:28-59,104-184`), and the gap screen is tied to its own points-only session (`src/lib/grammar/GrammarPractice.svelte:42-75`). Both must become components before one session can show both.
- `createStudySession` requires `kind: 'cards' | 'points'` and uses it only to read and grant the extra allowance, when `step` is set (`src/lib/study/study-session.svelte.ts:21,55-56,92-96`).
- Navigations are answered with the cached shell (`src/lib/offline/cache.ts:75`), so a new route needs no offline work.

## Decisions

1. **One mixed session** of cards and grammar points, ordered by due time (user).
2. **Due items only**, from every level, including levels above the stored one. No new items, no allowance, no "more" button (user).
3. **Home adds "Review N due"** above the "Study" and "Practise" links, which stay as they are, so due items at the stored level are counted in both (user).
4. **Nothing due shows nothing** on home (user).
5. **The home link also shows with no level stored**, as the review ignores the level.
6. **The page is `/review`**, heading "Review", title "Review – German Review", with "Back to home" first. Empty text "Nothing to review". Progress line "N items left".
7. **Cards and points behave as on their own screens**: reveal, typed toggle, suspend (cards only), repeats within a session. The typed toggle holds for the whole session, even across points.
8. **Order is due time only.** A word's two directions may come close together, as they already can among due cards in a deck. At equal due times cards come before points (the sort is stable).
9. **No cap** on the number of due items, as in the existing queues.
10. **New code goes in `src/lib/review/`** (queue and save). The shared screens go beside their domains: `src/lib/flashcards/CardExercise.svelte`, `src/lib/grammar/GapExercise.svelte`.
11. **E2e makes items due by studying them and moving `page.clock` forward**, not by importing hand-written schedules.
12. **Near-synonym prompts are a known limit** (user). `/review` mixes all decks and shows no topic, so prompts such as "first (of all)" (_zuerst_) and "first of all" (_zunächst_) could be confused when typing. No two of the 1725 reviewed words share a gloss (case ignored, checked 2026-12-24). A topic line was rejected, as it can hint at the answer.
13. **The home count is not optimised** (user). `queueWithin` parses the schedule of every card at every level. Its cost is unmeasured, so it joins the phone speed check in `docs/manual-checks.md`.

## Cycles (one commit each, suite green at every commit)

First, create the branch and commit this plan on its own. Before a single Playwright run, rebuild against the fixture (`CONTENT_DIR=e2e/content npm run -s build`).

1. **Queue.** Red: `src/lib/review/queue.test.ts`, "returns due cards and points from every level, earliest first". New `src/lib/review/queue.ts`: `ReviewItem` is `{ key, kind: 'card', card } | { key, kind: 'point', point }`, and `buildReviewQueue({ content, records, now })` passes every deck's cards and every grammar point to `queueWithin` with `allowance: 0`.
2. **Queue guard** (cycle 1 covers it): new, suspended and not-yet-due items are left out. Same test file.
3. **Save.** Red: `src/lib/review/review.test.ts`, "saves a card as a card and a point as a point, and returns the review count". `reviewCard` returns `reviewItem`'s whole result, `{ dueAt, reps }` (`src/lib/flashcards/review.ts:48-56` drops `reps` today). New `src/lib/review/review.ts`: `reviewDueItem` calls `reviewCard` or `reviewPoint` by `kind` and returns `{ dueAt, reps }`.
4. **Refactor: card screen.** Guard: the unit suite and the full e2e suite, both before committing. Move the card markup, the `details` snippet, the grade list, and the `revealed`, `typedAnswer` and `feedback` state into `src/lib/flashcards/CardExercise.svelte`. Props: `card`, `typed` (bindable, so it outlives the component), `grade`, `suspend`, `advance`. The component resets its own state after `advance()`, as `resetCard` does now, because a repeated card does not remount it. The deck page keeps the session, the progress line and `SessionDone`.
5. **Stored review counts.** Red: a test in `src/lib/grammar/points.test.ts` for `storedReps(records)`, a map of key to `reps`, 0 for an unreadable schedule. Move the expression at `GrammarPractice.svelte:51-55` into it.
6. **Refactor: gap screen.** Guard: as in cycle 4. Move the gap markup and the `typedAnswer` and `feedback` state into `src/lib/grammar/GapExercise.svelte`. Props: `entry`, `reps`, `grade`, `onreps`, `advance`. The component calls `onreps` in the same synchronous block that sets `feedback`, as `GrammarPractice.svelte:71-72` does now, so the next sentence cannot flash up first. `GrammarPractice` keeps the session, the `reps` map and `SessionDone`.
7. **Empty review page.** Red: add `['/review', 'Review – German Review', getByText('Nothing to review')]` to `e2e/pages.ts`, which the accessibility and layout specs loop over, and in new `e2e/review.spec.ts` a test that the page links back home. `SessionDone` shows a second "Back to home" link when empty, so the test waits for "Nothing to review" and clicks the one in `main > :first-child`. New `src/routes/review/+page.svelte`: heading, "Back to home" first, the "Progress storage is unavailable" alert, a study session over `buildReviewQueue` and `SessionDone`. Make `kind` optional in `StudySessionOptions`; without it there is no extra allowance and no "more", whatever `step` says.
8. **Review cards.** Red: `e2e/review.spec.ts`. With level A1, study the `a2-house` deck, move the clock 60 days on, open `/review`, grade all four cards, and expect "4 reviewed" and, after a reload, "Nothing to review". Add the seeding helper to `e2e/seed.ts`: it installs `page.clock` before the first `goto`, and waits for each finished summary before `fastForward`. The page renders `CardExercise`, shows "N items left" and saves through `reviewDueItem`.
9. **Review points.** Red: `e2e/review.spec.ts`. Also practise `e2e-sein` before moving the clock. It falls due first (Good twice is 2 days, Easy is 8). Expect "Ich ___ müde.", answer it wrong, and expect "Du ___ mein Freund." when it returns. The page renders `GapExercise` for a point and holds `let reps = $derived(storedReps(study.records))`, overridden through `onreps`.
10. **Suspend.** Red: `e2e/review.spec.ts`, a suspended card leaves the session without counting. The session gets a `suspend` that calls `setSuspended` for cards. Until this cycle `study.suspend()` does nothing.
11. **Guards** (cycles 8 and 9 cover them). In `e2e/review.spec.ts`, the typed toggle stays on across a point. The queue starts as _sein_, _der Tisch_, _die Lampe_, _table_, _lamp_: answer _sein_ wrong; grade the two German cards Easy; on "table" turn Typed on and type `Tisch`; on "lamp" type a wrong answer; answer _sein_ with "bist"; when "lamp" returns, Typed is still checked. A lapsed card returns in 10 minutes (checked against the installed `ts-fsrs`, 2026-12-24), inside the 20-minute session window. In `e2e/a11y.spec.ts`, no violations on a revealed card and on a gap with feedback at `/review`.
12. **Home link.** Red: `e2e/home.spec.ts`, with level A1 and due A2 cards, home shows "Review 4 due" linking to `/review`. `+page.svelte` counts `buildReviewQueue(...)` in `onMount` and, when the count is above zero, shows the link after the progress panel, outside the `{#if summary}` block.
13. **Home guards** (cycle 12 covers them): the link shows with no level stored, and is absent when nothing is due. Both wait for `dashboard` first.
14. **Docs.**
    - `AGENTS.md`: add `src/lib/review/` and `src/routes/review/` to the `docs/agents/study.md` row.
    - `docs/agents/study.md`: the review session takes due items from all levels and no new ones; decision 12's limit.
    - `docs/agents/ui.md`: "Back to home" is first on the review page too; the review link must not contain "Flashcards", "Grammar" or "Settings" (line 5); with no level stored it sits between the panel and the status sentence (line 6); it follows the panel (line 32).
    - `docs/manual-checks.md`: the phone speed check (plan 55) also covers home's all-level count.
    - `README.md`: a "Using the site" bullet and `review` in the domain logic paragraph.
    - `docs/todo.md`: remove item 1 and start the suggested order at 4 and 2.
    - Run `npm run verify`.

## Tests touched by user-visible text

No existing test needs changing.

- `e2e/home.spec.ts:122` matches `/^(Study|Practise)/`, which "Review N due" does not match.
- `home.spec.ts` finds other home links by "Flashcards", "Grammar" and "Settings", none of which the new link contains.
- `e2e/pages.ts` gains a row (cycle 7).

## Deviations
