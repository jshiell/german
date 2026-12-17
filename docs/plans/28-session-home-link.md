# Plan 28: A path back to the home page from the session-complete screen

The screen shown when a study or practice session ends (and the "nothing to study" screen) offers a "Back to home" link, and grammar pages get the same top-of-page link flashcards already have. Implement on a new branch `28-session-home-link` from main.

## Problem

- The finished screen is the shared `src/lib/SessionDone.svelte`: a heading, the `summary` panel and an optional "more" button (finished branch `:21-35`). It has no link. The empty screen (`reviewed === 0`) is a sentence and the same optional button (`:16-20`). It is used by the flashcards study page and by `GrammarPractice.svelte` (level practice `/grammar/practice` and one-point `/grammar/[point]/practice`).
- Flashcards pages already have a "Back to home" link, first on every page, from `src/routes/flashcards/+layout.svelte:8` (`<p class="actions"><a href={resolve('/')}>Back to home</a></p>`), and `src/routes/flashcards/+error.svelte` re-renders the root error page so the layout also wraps an unknown deck's 404. It sits at the top, away from where a finished session ends.
- Grammar pages have no home link at all: there is no `src/routes/grammar/+layout.svelte` or `+error.svelte` (the routes are `+page.svelte`, `[point]/`, `practice/`). On grammar the finished screen is a dead end except for the browser's back button.
- `.actions a` is styled as a tile with `min-height: 2.75rem` (`src/app.css:79-90`), so a link in `<p class="actions">` meets the tap-target rule.
- Focus: `SessionDone` focuses the "more" button on the finished screen only (`use:focusOnMount`, `SessionDone.svelte:31`). A link added to it does not take focus.
- Two links with one name: once `SessionDone` has the link, a finished flashcards screen has two "Back to home" links (layout top, `SessionDone` bottom), and after cycle 2 so does a grammar one. A locator by role and name alone, or with `.last()`, would already match the layout link, so a test for the `SessionDone` link must be anchored to the screen's own content (`reviewed` test id, or the empty text), not to the link name alone.
- Pinned strings and orders (grep of `src` and `e2e` for `Back to home` and the Tab order; cycle 0 re-runs it):
  - `e2e/flashcards.spec.ts:28-41`: each of five flashcards paths has exactly one "Back to home" link and it works. None of these paths is a finished screen, so the count stays one.
  - `e2e/home.spec.ts:32` (no such link on home), `e2e/layout.spec.ts:193-197` (tap target on a flashcards page) and `e2e/keyboard.spec.ts:99-100` (gender drill: the link is the first Tab stop) stay.
  - `e2e/keyboard.spec.ts:44-49`: on the grammar choice gap nothing is focused, then the first `Tab` is expected to land on the first option. The test reaches the gap by pressing Enter on Next, which removes the focused button. Whether Tab then goes to the new top link or to the option after the removed node is unverified (Chromium keeps a focus navigation starting point where a removed node was). Cycle 2 runs the spec unchanged first.
  - `e2e/grammar.spec.ts:162-166` (unknown point shows "Page not found") stays; the new error file must keep it.
  - Finished-screen text pinned in `e2e/flashcards.spec.ts:99,133,149,169,251,394`, `e2e/grammar.spec.ts:143,155`, `e2e/home.spec.ts:123`, `e2e/keyboard.spec.ts:26,57,129`, `e2e/a11y.spec.ts:79,122` and `e2e/layout.spec.ts:329-331` is the `reviewed` and `grade-counts` text and the panel; none changes.
  - `e2e/pages.ts` lists `/flashcards/zz-nope` (`:27-31`) but no grammar 404, so the a11y and layout specs never scan a grammar 404.
- Unverified: how screen readers treat the new link (plain link text in DOM order), and whether axe's same-name-link rule accepts two links with one name and href (expected: pass or incomplete; the scans at `a11y.spec.ts:79,122` will show it).

## Decisions

1. **Where** (user's answer): in `SessionDone`, on both the finished and the empty screen, so one change covers flashcards study and both grammar practice pages.
2. **Wording and look** (user's answer): "Back to home" as `<p class="actions"><a href={resolve('/')}>Back to home</a></p>`, after the "more" button, the same as the layout link. Two links with this name on finished screens is accepted.
3. **Grammar top link** (user's answer): add `src/routes/grammar/+layout.svelte` with the same link, first on every grammar page, and `src/routes/grammar/+error.svelte` re-rendering the root error page (as flashcards does) so an unknown point's 404 is wrapped too. Kit picks the nearest `+error.svelte` strictly above the failing `[point]/+layout.ts`; this is the behaviour AGENTS.md documents for flashcards, assumed to hold for grammar and pinned by a test.
4. **Focus:** the link takes no focus. The "more" button keeps focus on the finished screen.
5. **Home page:** unchanged. No new `<li>`, heading or link text on home, so `home.spec.ts` substring lookups hold.
6. **No unit test for the component:** unit tests run in `node` with no component rendering, so `SessionDone` is covered by e2e only, as today.
7. **Locators (review finding 1, accepted):** tests for the `SessionDone` link anchor to the screen: `getByTestId('reviewed')` then `xpath=following::a` named "Back to home", and on the empty screen the empty text then `following::a`. No `.last()`. No `data-testid` is added to the markup.
8. **Keyboard spec (review finding 2, accepted):** `keyboard.spec.ts:44-49` is not edited until the grammar layout exists and the spec has been run unchanged. If it passes, it stays and the result goes into AGENTS.md; if it fails, add a Tab step to the link first, with the run recorded in Deviations.
9. **Gate (review finding 3, accepted):** every cycle runs `npm run verify` (each changes an e2e spec), after `npm run format`, `lint`, `check`, `test`.
10. **Flashcards empty screen:** not tested separately. It is the same `SessionDone` branch as the grammar empty screen, which is tested.
11. **TDD:** cycles 1 and 2 are e2e reds. Cycle 3 is a guard.

## Cycles (one commit each, suite green at every commit)

0. **Check (no commit).** Run `grep -rn "Back to home" e2e src` and grep `e2e/keyboard.spec.ts` for `Tab` presses; confirm the lists above. Done when the touched-test list below is confirmed.
1. **Red, then green: link on the session-complete and empty screens.** Failing e2e (anchored per Decision 7), each checking the link is visible, clicking it, then expecting URL `/` and the dashboard: the flashcards finished screen (`flashcards.spec.ts`, after the six-card run), the grammar level-practice finished screen and, after the reload, its empty screen (`grammar.spec.ts:130-155`). Confirm all three fail before the change. Minimal change: the `<p class="actions">` link in `SessionDone.svelte`, in both branches, after the optional button. Files: `src/lib/SessionDone.svelte`, `e2e/flashcards.spec.ts`, `e2e/grammar.spec.ts`. `npm run verify` passes; the new e2e tests rerun 10 times.
2. **Red, then green: grammar pages link home from the top.** Failing e2e: a parametrised test in `grammar.spec.ts` over `/grammar`, `/grammar/e2e-haben`, `/grammar/e2e-haben/practice`, `/grammar/practice` and `/grammar/zz-nope` (same shape as `flashcards.spec.ts:28-41`) finds a "Back to home" link, clicks it, and expects `/` and the dashboard. Add a `/grammar/zz-nope` row to `e2e/pages.ts` (title `Page not found – German Review`, h1 `Page not found`), a guard once the error file exists. Steps: add `grammar/+layout.svelte`; run the whole e2e suite with `keyboard.spec.ts` unchanged and record whether `:44-49` passes (Decision 8); then add `grammar/+error.svelte` so the 404 row turns green. Cycle 1's anchored tests still pass with two links. Files: `src/routes/grammar/+layout.svelte`, `src/routes/grammar/+error.svelte`, `e2e/grammar.spec.ts`, `e2e/pages.ts`, and `e2e/keyboard.spec.ts` only if the unchanged run fails. `npm run verify` passes; the new and changed e2e tests rerun 10 times.
3. **Guard: tap target, layout and order.** In `layout.spec.ts`: "Back to home" has a tap target of at least 44px on a grammar page (beside `:193-197`) and on a finished screen (anchored locator) at 375px; the finished screen has no sideways scroll at 320px. In an allowance-used-up spec (`useUpAllowance`): the link follows the "more" button in DOM order, and the button is still focused (`keyboard.spec.ts:132` already pins the focus). They pass already because of `.actions a` and the cycle 1 markup; if one fails, fix it here. Files: `e2e/layout.spec.ts`, one allowance spec, and `src/app.css` only if needed. `npm run verify` passes.
4. **Docs and final check.** `AGENTS.md`: the flashcards-layout bullet (`:65`) covers grammar too (layout and error file, and that grammar paths below a point that match no route still get the plain root error page); the Shared bullet or Grammar section notes that `SessionDone` puts "Back to home" after the "more" button, without focus, that finished screens have two links with this name so tests anchor to the screen, and the Tab-order result from cycle 2. `npm run verify` exits 0; record totals under "Final results" in Deviations. Files: `AGENTS.md`, this plan.

## Tests touched by user-visible text

- `e2e/keyboard.spec.ts:44-49` (grammar choice gap, first `Tab`): run unchanged in cycle 2; changed only if it fails.
- `e2e/grammar.spec.ts:130-155` and `e2e/flashcards.spec.ts` finished screen: gain assertions in cycle 1.
- `e2e/pages.ts`: gains the grammar 404 row in cycle 2.
- `e2e/flashcards.spec.ts:28-41`, `e2e/home.spec.ts:32`, `e2e/layout.spec.ts:193-197`, `e2e/keyboard.spec.ts:99-100`, `e2e/grammar.spec.ts:162-166`: unchanged and still hold.
- `e2e/a11y.spec.ts:79,122`: axe scans of the finished screens now include the link; unchanged.

## Deviations

- Cycle 1 (`3fa3a74`): the three red tests were confirmed failing before the change (2 tests, covering the finished, and via reload, empty screens); 10x rerun passed (20).
- Cycle 2 (`2fc9afd`): with `grammar/+layout.svelte` added and `keyboard.spec.ts` unchanged, the full e2e suite passed except the `/grammar/zz-nope` row, so Tab after Next goes to the first option, not the top link; `keyboard.spec.ts` is not edited (Decision 8). Adding `grammar/+error.svelte` turned the 404 row green. The new links test (100 runs) and `keyboard.spec.ts` (50 runs) passed 10 times each.
- Cycle 3 (`e9d1a19`): the guards passed on first run (3 layout tests, plus a Tab/Shift+Tab step in the "more button" keyboard test); 10x rerun passed.
- Final results (cycle 4): `npm run verify` exit 0 (413 unit, 217 e2e); after the audit follow-up, 218 e2e.
- Audit follow-up: the grammar finished-screen link was only checked as visible in cycle 1; the test is now split into finished and empty tests, each clicking the link and expecting `/` and the dashboard.
