# Plan 97: A clearer "Coming up" box

## Problem

To-do item 60 (`docs/todo.md:60`): make the "Coming up in the next 7 days" box on home easier to read, for example by making the heading stand apart from the content.

A screenshot of the built app at 375px, light and dark, on 2026-12-30 (fixture content, one card due the next day) showed:

- The heading is the table's `caption` (`src/routes/+page.svelte:275`). Its only style is left alignment (`src/app.css:258-261`), so it has the size and weight of the rows and reads as one of them.
- The seven rows have no space or line between them; no rule in `src/app.css:231-269` gives any.
- A day with nothing due looks the same as a day with reviews: both cells are plain text (`src/routes/+page.svelte:278-281`).

## Decisions

1. **How does the heading stand apart?** Bold, with a line under it that is thicker than the lines between rows.
   - Not taken: the same thin line as the rows. Only the bold would set the heading apart.
   - Not taken: a larger size too. The box sits below the links and should stay quiet.
   - Not taken: a real `h2`. It adds a heading to home, which `docs/agents/ui.md` rules out for styling, and the caption already names the table.
2. **How are the rows told apart?** A little space in each row and a thin line between rows, so a date on the left is easy to follow to its count on the right.
   - Not taken: striped rows. They need a new colour token in both schemes.
3. **Days with nothing due?** Muted, so the days with reviews stand out. The 0 stays.
   - Not taken: leaving such days out. The week would have gaps, and the box would change height.
4. **What else?** Nothing: the heading text, the seven rows, the box's place and the "Nothing more due in the next 7 days" message stay as they are.
5. **Which styles?** The existing `--border` and `--muted` tokens, and the existing `.muted` class (`src/app.css:163-165`) on the row. No new colours.
6. **Who judges it?** The tests pin the styles; whether it reads well is for you, so the plan 75 manual check is extended.

## Cycles (one commit each, suite green at every commit)

All three tests go in `e2e/layout.spec.ts`, in a new `test.describe('the forecast table')` with `test.use({ timezoneId: 'UTC' })` inside "secondary buttons, feedback and the session summary" (`e2e/layout.spec.ts:513`), which has `styleOf` and `tokenColour`. One `test.beforeEach` there, added in cycle 1, fixes the clock at `SEED_TIME`, imports `scheduledBrot(1, '2026-06-02T18:00:00.000Z')` as `e2e/layout.spec.ts:483-485` does, opens home and waits for the table. That gives one day with a review and six with none.

1. **Set the heading apart.**
   - Red: the caption has a font weight of at least 600 and a bottom border of at least 2px.
   - Change: in `src/app.css`, `.forecast caption` gets `font-weight: 700`, `padding-bottom: var(--space-2)` and `border-bottom: 2px solid var(--border)`.
2. **Separate the rows.**
   - Red: the second row has a top border of exactly 1px, and both its date (`rowheader`) and its count (`cell`) have at least 4px of top padding.
   - Change: in `src/app.css`, `.forecast tr + tr { border-top: 1px solid var(--border); }` and `.forecast th, .forecast td { padding: var(--space-1) 0; }`, which also lines their text up with the heading.
3. **Mute the days with nothing due.**
   - Red: the "Wed 3 Jun" row has the `--muted` colour and the "Tue 2 Jun" row does not.
   - Change: `class:muted={count === 0}` on the `<tr>` in `src/routes/+page.svelte:278`.
   - Same commit: extend the forecast bullet of `docs/agents/ui.md:12` (heading set apart, empty days muted); in the plan 75 entry of `docs/manual-checks.md:25-29`, add to Expected that the heading stands apart and the days with reviews stand out; remove item 60 from `docs/todo.md`.

## Tests touched by user-visible text

No string changes. Tests that find the box: `e2e/home.spec.ts:560-610` (table name, seven rows, a row by its date, the empty message), `e2e/layout.spec.ts:480-494` (the table fits at 320px) and `:701-708` (the panel), and `e2e/a11y.spec.ts:314-322` (axe on the table in both schemes, which covers the muted rows' contrast). All should pass unchanged.

## Deviations
