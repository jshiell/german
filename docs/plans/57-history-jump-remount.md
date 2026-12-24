# Plan 57: Keep exercises apart when jumping through history

Branch `plan-57-history-jump-remount`.

## Problem

R4 in `docs/todo.md`: jumping back several history entries, from one point's practice to another's, shows one point's title over the other's sentence.

Kit keeps the page component when only the route parameters change: it renders `<Component {data}>` with no key (`node_modules/@sveltejs/kit/src/runtime/components/root.svelte:31-39`, Kit 3.5.2). The title follows `data`, but state built once stays:

- Point practice: the session is created once and loaded on mount (`src/lib/grammar/GrammarPractice.svelte:42`, `:62`).
- Deck study: the same, in the page script (`src/routes/flashcards/[deck]/study/+page.svelte:20-35`).
- Deck page: the suspended list is read on mount (`src/routes/flashcards/[deck]/+page.svelte:15-31`).
- Gender drill: `position` and `result` are page state (`src/routes/flashcards/[deck]/gender/+page.svelte:10-11`).

Spike on 2026-12-23 (throwaway, removed), e2e build in headless Chromium, with a second fixture deck added:

- Point practice showed "Practise haben in the present tense" over "Ich ___ müde.".
- Deck study showed "Study food" over the other deck's card.
- The deck page lost its "Suspended" list.
- With `{#key page.url.pathname}` around `{@render children()}` in `src/routes/+layout.svelte`, all three were right, and the whole e2e suite passed with the second deck present (272, including the 4 spike tests).

The gender drill was not reproduced: the spike left the route before jumping in a way that reset it. That its `position` carries over is read from the code; cycle 4 shows it.

## Decisions

1. **The root layout keys the page on `page.url.pathname`** (user). One place covers every page, including new ones. A `{#key}` inside each page, as the todo suggests, would not reset state held in the page script. Section layouts keyed on the parameter and per-page components were rejected.
2. **The tests make two entries for one route with an injected link, then jump with `history.go(-2)`.** Kit handles the link as a client-side navigation, and the app has no link from one point or deck to another.
3. **A second fixture deck, `house`, at level A2.** Deck tests need two decks. At A2 it changes no count in the existing specs. It must be listed in the fixture order: `npm run validate-content` lints `e2e/content` and fails on an unlisted deck (`src/lib/content/lint.ts:114-155`), which the build does not.
4. **A jump between two entries for the same address keeps the page as it is.** The exercise on screen is the right one.
5. **Tests wait for stored content, never a heading.** Headings follow `data` at once, while the queue or list is read later (`src/lib/study/study-session.svelte.ts:69-82`), so a jump made before that read would pass without the fix.
6. **Tests check that the document was never reloaded.** Kit starts handling links only after its first render (`node_modules/@sveltejs/kit/src/runtime/client/client.js:559-570`); an earlier click loads the page afresh, which would pass without the fix.

## Cycles (one commit each, suite green at every commit)

All tests are in a new `e2e/history.spec.ts`, with two helpers:

- `follow(page, path)`: in one `page.evaluate`, append an `<a href>` to the body, click it and remove it; then wait for the address.
- `jumpBetween(page, to, loaded, onTo?)`, called once the starting page shows its stored content: mark `<html>` with a data attribute; follow `/` and wait for `dashboard`; follow `to` and wait for `loaded`; run `onTo` if given; call `history.go(-2)`, wait for the starting address and assert that the mark is still there.

Playwright runs against `build/`, so rebuild (`CONTENT_DIR=e2e/content npm run build`) after each change to app code or content.

1. **A jump between two points shows the right one.** Test: open `/grammar/e2e-haben/practice`, wait for `sentence` to contain "Hunger", jump to and from `/grammar/e2e-sein/practice` (waiting there for "müde"): the heading is "Practise haben in the present tense" and `sentence` contains "Hunger". See it fail on `sentence`. Change: in `src/routes/+layout.svelte`, wrap `{@render children()}` (`:9`) in `{#key page.url.pathname}`, with `page` from `$app/state` and a one-line comment saying why. Files: `+layout.svelte`, `e2e/history.spec.ts`.
2. **Deck study** (guard: cycle 1 covers it). Test: open `/flashcards/a1-food/study`, wait for `front` to read "das Brot", jump to and from `/flashcards/a2-house/study` (waiting there for "der Tisch"): `front` reads "das Brot". Change: add `e2e/content/a2/words/house.json` and `"A2": { "decks": ["house"] }` to `order` in `e2e/content/levels.json`. The deck is level `A2`, topic `house`, with two reviewed nouns in this order: `e2e-tisch` (`der`, `Tisch`, "table") and `e2e-lampe` (`die`, `Lampe`, "lamp"), each with a plural and an example. Run `npm run validate-content` before committing. Files: `house.json`, `levels.json`, `history.spec.ts`.
3. **Deck page** (guard). Test: on `/flashcards/a1-food/study` click "Suspend" and wait for "die Milch"; follow `/flashcards/a2-house/study`, click "Suspend" and wait for "die Lampe"; follow `/flashcards/a1-food` and wait for "das Brot" in the list; jump to and from `/flashcards/a2-house` (waiting there for "der Tisch" in the list): the one list item contains "das Brot". File: `history.spec.ts`.
4. **Gender drill** (guard). Test: open `/flashcards/a1-food/gender`, wait for `lemma` "Brot", jump to and from `/flashcards/a2-house/gender` (waiting there for "Tisch"). On the house drill, before the jump: answer, click "Next", wait for "Lampe", answer again and wait for `feedback`. After the jump `lemma` reads "Brot", and then `feedback` has count 0. File: `history.spec.ts`.

For each guard, run it once with the `{#key}` removed (rebuild, do not commit) and see it fail on a content assertion, not on a wait or the mark.

5. **Docs.**
   - `docs/agents/ui.md`: the root layout keys each page on the path, so a page may build its state once from `data`; keep the key.
   - `docs/todo.md`: remove R4 and the "Fix first" section it empties; rename "Then strengthen the design" to "Strengthen the design"; the "Suggested order" line becomes "R5 to R8 as one plan."

## Tests touched by user-visible text

None: no user-visible string changes.

## Deviations

- Cycle 3 loads its set-up pages with `page.goto` instead of following links: a link from one study page to the other already mixes them up without the key, so the guard failed in set-up (`6c6f5c3`).
- Cycle 2 also updates the fixture deck count in `src/lib/content/vite-plugin.test.ts` from 1 to 2: that test pins it, which the plan missed (`d72ef21`).
