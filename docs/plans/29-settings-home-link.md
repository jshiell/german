# Plan 29: A link from the Settings page back to the home page

The Settings page gets a "Back to home" link, first on the page, like the flashcards and grammar pages. Implement on a new branch `29-settings-home-link` from main.

## Problem

- The Settings page (`src/routes/settings/+page.svelte`) has a `<title>` and an `<h1>Settings</h1>` (`:92`) and no way back to home except the browser's back button. It is a single route with no layout; the root layout wraps it in `<main>` only (`src/routes/+layout.svelte`).
- Flashcards and grammar each have a layout holding `<p class="actions"><a href={resolve('/')}>Back to home</a></p>` (`src/routes/flashcards/+layout.svelte:8`, `src/routes/grammar/+layout.svelte:8`), both importing `resolve` from `$app/paths`. `.actions a` is a tile with `min-height: 2.75rem` (`src/app.css:79-89`), so the link meets the tap-target rule.
- Nothing on Settings auto-focuses (no `focusOnMount`), so a link first in the DOM becomes the first Tab stop. The h1 cannot take focus, so a Tab test alone does not prove the link sits before it.
- Existing tests (grep and review of `e2e`): no spec finds a link by role on the Settings page itself, and no Tab press starts there. Every opener of `/settings` uses radios, labels, buttons, test ids, text or the heading: `settings.spec.ts` (all tests), `home.spec.ts:52`, `flashcards.spec.ts:5`, `grammar.spec.ts:5`, `seed.ts:30` (`useUpAllowance`), `layout.spec.ts:130,167,185`, `a11y.spec.ts:127,138`, `deep-link.spec.ts:11`. The link lookups by name `Settings` (`home.spec.ts:7,102`, `layout.spec.ts:176`, `a11y.spec.ts:151`) run on the home page, and "Back to home" does not contain "settings". `e2e/home.spec.ts:32` asserts home has no such link and is unaffected.
- `e2e/pages.ts:7` lists `/settings`, so the axe scans and the layout specs (including the 320px "every control inside the viewport" loop over `main a`) already cover the page with the link. Expected to pass; unverified until run.
- Unverified: how screen readers treat the link (plain link text in DOM order).

## Decisions

1. **Placement** (user's answer): the link goes in `settings/+page.svelte`, not a new layout or a shared component. It is a third copy of one line of markup; extracting a component was considered and rejected as out of scope.
2. **Position** (user's answer): first on the page, before the `<h1>`, as on flashcards and grammar.
3. **Markup:** `<p class="actions"><a href={resolve('/')}>Back to home</a></p>`, between `</svelte:head>` and `<h1>`, importing `resolve` from `$app/paths`.
4. **No focus change:** the link takes no focus; Settings auto-focuses nothing today.
5. **Home page and other pages:** unchanged; home must still have no such link.
6. **Guards (review findings 1, 2):** the Tab test lives in `keyboard.spec.ts`, awaits the Settings h1 before pressing Tab (the page is client-rendered), then awaits `toBeFocused()`. A separate assertion checks the link is inside `main`'s first child, which pins "before the h1". A mutation check (link moved below the form controls) must make both fail before reverting.
7. **Fail fast (finding 6):** the cycle 1 test asserts `toHaveCount(1)` before clicking, so the red is a count failure, not a click timeout.
8. **Commits (finding 4):** guards and docs are separate commits.
9. **Gate:** `npm run format`, `lint`, `check`, `test`; `npm run verify` runs in every cycle, since e2e specs change in each.

## Cycles (one commit each, suite green at every commit)

0. **Check (no commit).** Run `grep -rn "Back to home" e2e src` and grep `e2e` for `/settings` and for `getByRole('link'` near those lines; confirm the lists above. Done when the touched-test list below is confirmed.
1. **Red, then green: the link.** Failing e2e in `settings.spec.ts`: `/settings` has one "Back to home" link (`toHaveCount(1)`); clicking it goes to `/` and shows the dashboard. Run it and confirm it fails before the change. Minimal change: the `<p class="actions">` link and the `resolve` import in `settings/+page.svelte`. Files: `src/routes/settings/+page.svelte`, `e2e/settings.spec.ts`. `npm run verify` passes; the new test reruns 10 times.
2. **Guard: tap target and Tab order.** In `layout.spec.ts` beside the flashcards (`:206-210`) and grammar (`:212-216`) cases: "Back to home on Settings" has a tap target of at least 44px at 375px. In `keyboard.spec.ts` (precedent `:99-100`): load `/settings`, await the Settings h1, assert the link is in `main`'s first child, press Tab and expect the link focused. Mutation check: move the link below the form controls, confirm the Tab and first-child assertions fail, revert. Both guards pass on the cycle 1 code; if one fails, fix it here. Files: `e2e/layout.spec.ts`, `e2e/keyboard.spec.ts`. `npm run verify` passes; the new tests rerun 10 times.
3. **Docs and final check.** `AGENTS.md`: Settings carries its own "Back to home" link, first on the page and its first Tab stop, in the page and not a layout because Settings has none; put it beside the flashcards top-link bullet and the Accessibility focus notes. `npm run verify` exits 0; record the totals under "Final results" in Deviations. Files: `AGENTS.md`, this plan.

## Tests touched by user-visible text

- None change. New cases are added to `e2e/settings.spec.ts`, `e2e/layout.spec.ts` and `e2e/keyboard.spec.ts`.
- `e2e/home.spec.ts:32` (no link on home), `e2e/flashcards.spec.ts:28-41` and `e2e/grammar.spec.ts` (links on their own sections): unchanged and still hold.
- `e2e/a11y.spec.ts` and `e2e/layout.spec.ts` scans of `/settings` (via `e2e/pages.ts:7`) now include the link; unchanged.

## Deviations
- Cycle 1 (`70a790f`): the new test failed on `toHaveCount(1)` before the change; 10x rerun passed.
- Cycle 2 (`d328329`): both guards passed on first run; 10x rerun passed (20). Mutation check (link moved to the end of the page): the first-child assertion failed. The Tab assertion was not reached, because the first-child assertion fails first, so it was not checked on its own.
- Final results (cycle 3): `npm run verify` exit 0 (413 unit, 221 e2e).
- Audit follow-up: the Accessibility Focus bullet in AGENTS.md gained a Settings clause (cycle 3 had only added the note after the SessionDone bullet). The Settings bullet stays where it is, beside the other page notes.
