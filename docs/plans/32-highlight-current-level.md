# Plan 32: Mark the current level in the home level list

The home page lists A1 to B2 as plain muted text, so it looks like navigation but does nothing and does not say which level is set. Mark the stored level. Implement on a new branch `32-highlight-current-level` from main.

## Problem

- `src/routes/+page.svelte:64-68` renders `<li>{level}</li>` for each of `LEVELS`, with no reference to the stored level. The page reads the level only inside `onMount` (`store.getLevel()`, `+page.svelte:28-30`, returning `Level | null`, `store.ts:18`) and uses it for the summary.
- The list is styled as muted inline text (`src/app.css:189-197`, `.levels`), so the user (A2 set in Settings) saw four identical, unhighlighted names.
- Tests pinning it: `home.spec.ts:35-40` asserts `getByRole('listitem')` has exactly the text `['A1','A2','B1','B2']`; that holds only if no text is added. `AGENTS.md` (Dashboard) says the home page adds no `<li>`.
- The page-table scan of home (`pages.ts:5`, looped in `a11y.spec.ts:10-20`) runs with no level chosen, but `a11y.spec.ts:135-144` ("home with a level chosen") already chooses A1, waits for `flashcards-progress` and runs axe on `/` in both schemes. That covers the marked state, so no new a11y test is added. Contrast is not a risk: `--text` on `--bg` is stronger than the muted text that already passes.
- Naming trap: `level` is already shadowed in `+page.svelte` by `{#each LEVELS as level (level)}` (line 65) and by `const [level, records, ...]` in `onMount` (line 28). The new state must not be called `level`.
- Unverified: how a screen reader announces `aria-current` on a list item.
- Unverified: the dashboard renders for a level with no content (the e2e fixture has only A1 content and `released: []`); checked in cycle 0.

## Decisions

1. **Marker:** `aria-current="true"` on the current level's `<li>`, and none on the others or when no level is stored. No text is added, so `home.spec.ts:39` holds. Bind `aria-current={level === storedLevel ? 'true' : undefined}`; never `false`, because Svelte 5's output for `aria-current={false}` is unverified.
2. **Look:** the current item is `--text` colour, bold (700) and underlined, the others stay muted and normal weight. Weight and underline carry it, so it is not colour alone. No new class: the rule is `.levels [aria-current='true']`. The colour change is not asserted.
3. **No hint when no level is set:** the dashboard already says "Choose a level to see your progress". Nothing else is added.
4. **Not links, no behaviour change:** switching level stays in Settings.
5. **State:** `storedLevel` (`Level | null`), set in the existing `onMount` after the `Promise.all`, null until loaded, so nothing is marked before the store has answered.
6. **Tests use A2** (not the first item), so a "marks the first item" bug is caught.
7. **Gate:** `npm run format`, `lint`, `check`, `test`; `npm run verify` in cycles that touch e2e.

## Cycles (one commit each, suite green at every commit)

0. **Check (no commit).** Grep `e2e` and `src` for `levels`, `listitem` and `aria-current` on the home page; confirm the touched list. Confirm the dashboard renders for A2 with the e2e fixture (`studyCounts` with no A2 content); if it throws, a `role="alert"` appears, and the plan must change to use A1 or add fixture content. Done when confirmed.
1. **Red, then green: the current level carries `aria-current`.** In `home.spec.ts`, after `chooseLevel(page, 'A2')` and `goto('/')` with the dashboard visible, the `A2` item has `aria-current="true"` and the A1, B1 and B2 items have none (red). Guard (passes before): with no level stored, once the dashboard is visible no item has `aria-current`. Add `storedLevel` state and bind the attribute as in Decision 1. Files: `+page.svelte`, `home.spec.ts`. `npm run verify` passes; rerun the new tests 10 times (optional, they are not timing-sensitive beyond the dashboard wait).
2. **Red, then green: the marked item looks different.** In `layout.spec.ts`, choose A2 inline in Settings (`goto('/settings')`, check the Level radio, wait for "Level saved", as the neighbouring tests do; `chooseLevel` exists only in `home.spec.ts`), `goto('/')`, wait for `getByTestId('dashboard')`, then with retrying `toHaveCSS` assert the A2 item (`page.locator('.levels li', { hasText: 'A2' })`) has `font-weight` `700` and `text-decoration-line` `underline`, while A1 has `400` and `none` (red). Add the CSS rule `.levels [aria-current='true'] { color: var(--text); font-weight: 700; text-decoration: underline; }`. Files: `app.css`, `layout.spec.ts`.
3. **Docs and final check.** `AGENTS.md` Dashboard: the level list marks the stored level with `aria-current="true"` and adds no text. Styling: the attribute-selector rule (not a class), not colour alone. `npm run verify` exits 0; record the totals under "Final results" in Deviations. Files: `AGENTS.md`, this plan.

## Tests touched by user-visible text

- `home.spec.ts:35-40` (list text): unchanged, no text is added.
- `home.spec.ts` other cases: no assertion on `aria-current`, unaffected.
- `a11y.spec.ts:10-20` home scan (no level): unchanged. `a11y.spec.ts:135-144` (level chosen) now scans the marked state with no edit.
- `layout.spec.ts`: new case only.

## Deviations

### Final results

`npm run verify`: exit 0, 438 unit tests, 238 e2e tests.
