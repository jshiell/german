# Plan 93: Study more from the home page

## Problem

To-do item 59 (`docs/todo.md:88`): "A 'study more' button on home. Show it when there are no pending study items. It offers both more cards and more grammar points."

What the code does today:

- Home shows "Nothing to study" and "Nothing to practise" with no way on (`src/routes/+page.svelte:191`, `:198`). "More" is only on a deck's study page and on `/grammar/practice` (plan 11, decision 3, where "No home-page link" was a user choice that item 59 now reverses), which means finding a deck first.
- The allowance is ready to use: `grantMore` adds a step to one kind for today (`src/lib/scheduling/allowance.ts:33-42`), `setAllowance` stores it (`src/lib/progress/idb-store.ts:260-262`), and `studyCounts` takes it as `extra` (`src/lib/stats/due.ts:50-58`). Home already passes `extraToday` (`+page.svelte:29-62`).
- The study pages offer "more" only when a step would add something (`moreAvailable`, `allowance.ts:45-51`). `studyCounts` returns numbers, not queues, so home needs its own comparison.
- Sync does not carry the allowance (no mention in `src/lib/sync/`), so a grant stays on the device.

## Decisions

1. **What counts as "no pending study items"?** No cards and no points to study at the chosen level, and no review due. These are the three links home fills as pending (`docs/agents/ui.md`, Dashboard). Weak spots do not count. With no level there is no button.
   - Not taken: ignoring reviews due (they are then only other levels' items). The button would show more often, but beside a filled "Review N due" it offers new work while old work waits.
   - Not taken: one button per kind, each shown when that kind has nothing. It helps someone who has finished cards but not grammar, but the item asks for "no pending study items".
2. **One button or two?** One, which adds a step of each kind that has more to give: 10 cards and 5 points. The learner then picks which filled link to follow; an unused grant lapses at midnight. Only the kinds the label names are granted, as the allowance is shared by all levels and a hidden grant would show up elsewhere. Accepted cost: unused points count as pending, so someone who does only the cards gets no second button on home until the points are done (the deck study page still offers more).
   - Not taken: two buttons, "Study more" and "Practise more". More choice, but pressing one makes something pending, so by decision 1 the other disappears.
3. **Label.** "Study more (up to 10 cards and 5 points)", "Study more (up to 10 cards)" or "Study more (up to 5 points)", naming only the kinds that would add something.
4. **What does pressing do?** Saves the grant and stays on home, which reloads: the progress lines and the filled "Study N cards in X" and "Practise N points" links appear and the button goes.
   - Not taken: going straight to a study page. It has to pick cards or grammar for the learner.
5. **Look and place.** An outlined (`secondary`) button after the two "Nothing to …" lines, which stay. A filled control on home means study waiting.
6. **Focus.** After a press the button is gone, so focus goes to the first study link that appeared (the cards link, else the points link). After a failed save the button keeps focus. A held Enter does not follow the link (`ignoreRepeatedEnter`). Nothing takes focus when the page loads.
7. **A failed save** shows `SaveError.svelte` ("Not saved, try again: …") under the button.
8. **Where does the comparison live?** `moreToOffer` and the label function `moreLabel` in `src/lib/stats/due.ts`, beside `studyCounts`. Home calls `moreToOffer` only when cards, points and reviews due are all 0, so one extra `studyCounts` run is enough and nothing runs while something is pending (plan 55: this call has been slow).
9. **Both kinds are saved in one write**, so a failure grants neither.
10. **A double click** is likely to land its second click on a link that took the button's place. Accepted: it only opens a page. Unverified, so it gets a manual check. Not taken: ignoring a repeat click near the button, as `repeatsAPress` does for word tiles (`src/lib/grammar/OrderAnswer.svelte:34`).
11. **A failed reload after a saved grant** is silent (`src/lib/reloader.svelte.ts:18-20`): the button stays, and a second press adds another step. Accepted: rare and harmless.
12. **The error state** is a `moreError` of its own, not `saveError`, which reads "Level not saved". It shows only with the button and is cleared on each press and in `choose()`.

## Cycles (one commit each, suite green at every commit)

This plan file is committed first on the branch, before cycle 1.

1. **What more would add.** Failing unit tests in `src/lib/stats/due.test.ts`, all with limits of 0: with unstarted words and points, `moreToOffer` returns `{ cards: CARDS_STEP, points: POINTS_STEP }`; with no unstarted card it returns 0 cards, likewise points; after a first grant has been used (`extra` of 10 cards and 5 points, a log with that many keys first reviewed today, more items unstarted) it returns both steps again. Change: `moreToOffer(input: StudyCountsInput): Extra`, for a level with nothing to study: one `studyCounts` call with a step added to each kind, reporting the step of each count above 0. Files: `due.ts`, its test.
2. **The button.** Failing e2e in `e2e/home.spec.ts`, in a UTC `describe` with `page.clock.setFixedTime(SEED_TIME)`: after `importLimits(page, { cards: 0, points: 0 })`, "Study more (up to 10 cards and 5 points)" shows; press it; "Study 6 cards in food" and "Practise 2 points" show and no button matches `/more/`; after a reload the links are still there. Change in `+page.svelte`: `read` calls `moreToOffer` only when `counts.cards` and `counts.points` are 0, else returns none; the button shows when either step is above 0 (fixed label here); pressing re-reads the allowance from the store, calls `grantMore` for both kinds with the returned steps (a step of 0 changes nothing), does one `setAllowance`, then `home.load()`, and is disabled while in flight.
3. **Not while a review is due.** Failing e2e: with the fixed clock, level A1, limits 0 and one `e2e-tisch` record due at `SEED_TIME`, "Review 1 due" shows and no button matches `/more/`. Change: also require `reviewDue === 0` before calling `moreToOffer`. `importRecords` in `e2e/seed.ts` gains an optional `limits`.
4. **Label names what there is.** Failing unit tests for `moreLabel(steps: Extra)`: its three forms (decision 3). Failing e2e: limits 0 and every `a1-food` card suspended (both directions of `e2e-brot`, `e2e-milch`, `e2e-trinken`, with `suspendedCard`) shows exactly "Study more (up to 5 points)"; press it, wait for "Practise 2 points", choose A2 on home, and the flashcards line says "0 to study" (a guard on decision 2: the A2 fixture has 4 new cards). A second e2e guard: with the two A1 points suspended as well, "Nothing to study" shows and no button matches `/more/`. Change: `moreLabel` in `due.ts`, used by home.
5. **A failed save.** Failing e2e, two tests. Quick failure: after `breakStorage(page, 'put')`, Enter on the focused button shows "Not saved, try again: Quota exceeded" and the button stays focused; after `repairStorage`, Enter gives the links and no alert. Slow failure, modelled on `e2e/flashcards.spec.ts:893-910`: `breakStorage` and `holdSettings`, press, the button is disabled and not focused; `releaseSettings`, the alert shows and the button is focused. Change: `moreError` (decision 12), caught in the press handler and rendered with `SaveError`. Move the `refocusAfter` action from `src/lib/SessionDone.svelte:18-25` to `src/lib/focus.ts` and use it in both places.
6. **Focus on the new link.** Failing e2e in `e2e/keyboard.spec.ts` (UTC, fixed clock, limits 0): focus the button, `keyboard.down('Enter')`, the "Study 6 cards in food" link is focused; attach a click listener to that link that counts, `down('Enter')` again (a repeat), the count is 0; `up`. Change: after the reload and a `tick()`, focus the first study link if focus is on the body; add `<svelte:window onkeydown={ignoreRepeatedEnter} />` to home. Confirm the test fails with that line removed.
7. **Guards and docs** (no red). `e2e/a11y.spec.ts` scans home with the button in both schemes; `e2e/layout.spec.ts` checks it is a tap target, not filled with the accent colour, and at 320px inside the viewport with no sideways scroll. `docs/agents/ui.md`: Dashboard (when the button shows, its look), the `ignoreRepeatedEnter` list at line 56 (add home) and the focus rules at line 57 (the new link, the button after a failed save). `docs/agents/study.md:18`: home's button grants the kinds it names. `docs/manual-checks.md`, above `## Verified`: on a phone and with a mouse, double click or double tap the button and see where it lands (decision 10). Remove item 59 and its "Added on 2026-12-30" heading from `docs/todo.md`.

Finish with `npm run verify`.

## Tests touched by user-visible text

None needs changing.

- `e2e/home.spec.ts:314-323` (both limits 0) now also shows the button; it only asserts the progress lines and the two "Nothing to …" texts.
- `e2e/home.spec.ts:383`, `:441-458` and `e2e/layout.spec.ts:693-701` keep one kind pending, so no button.
- `e2e/layout.spec.ts:703-718` uses up cards only, so points stay pending and there is no button.
- `/more/` button matches in `e2e/flashcards.spec.ts` and `e2e/grammar.spec.ts` are on study pages, not home.

## Deviations

- "Say why study more could not save": adds a third e2e test, that pressing a level clears the message (decision 12).
- "Focus the new study link after study more": the held-Enter test is on the button after a failed save, not on the new link. Chromium does not click a link again for a repeated Enter (checked in 160: one click on a link, three on a button), so a test on the link passes with or without `ignoreRepeatedEnter`. The guard is as planned.
