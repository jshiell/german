# Plan 12: Flashcard navigation and session progress

## Problem

Two things found while reviewing the A1 pilot:

1. **No way back to the main menu from the flashcards.** `src/routes/+layout.svelte:1-9` wraps every page in a bare `<main>` with no navigation, by design (AGENTS.md "Accessibility and hosting": no site nav, because `home.spec.ts` finds links by substring). The four flashcards pages (`src/routes/flashcards/+page.svelte`, `[deck]/+page.svelte`, `[deck]/study/+page.svelte`, `[deck]/gender/+page.svelte`) link onward but never to `/`. Only the browser's back button returns.
2. **A study session feels unbounded.** A new card needs two Goods (or one Easy) to leave (`src/lib/flashcards/session.ts:28-41`, `SESSION_REPEAT_WINDOW_MS`), so a queue of 10 new cards runs for about 20 grades, and the study screen (`[deck]/study/+page.svelte:138-217`) shows nothing about how much is left. The user chose to keep the repeats and bound the feeling with a progress line.

What step 1 and the review found:

- `answer()` either moves the head to the end or drops it (`session.ts:34-40`), and `removeCurrent` drops it (`:44-46`), so `session.queue.length` is the number of distinct cards still to leave the session, including the card on screen. Suspend lowers it too.
- A `src/routes/flashcards/+layout.svelte` wraps the four pages. SvelteKit nested layouts render inside the root layout's `<main>`, so the one-`<main>` rule holds.
- **The layout does not wrap the unknown-slug error page.** SvelteKit 3.5.2 picks the nearest `+error.svelte` strictly above the failing node (`node_modules/@sveltejs/kit/src/runtime/error-chain.js:45-54`, `client.js:1599-1608`). `error(404)` comes from `[deck]/+layout.ts`, and there is no `flashcards/+error.svelte`, so `/flashcards/zz-nope` renders the root layout plus `src/routes/+error.svelte`. Inferred from source, not run: the generated manifest's `errors` slots, and the dev-server path (only the client path the `200.html` build uses was traced). The cycle 1 e2e checks it for real. A path below a deck that matches no route (`/flashcards/a1-food/zz`) always gets the plain root error page.
- `plural(count, noun)` exists only as a local function in `src/routes/+page.svelte:56-58`.
- A link placed before the `<h1>` becomes the first Tab stop. The gender drill auto-focuses nothing (`gender/+page.svelte:44-50`), and `e2e/keyboard.spec.ts:99-102` presses Tab from the body expecting `der`, so that test must change. The study-page keyboard tests are unaffected because Reveal, Good, Next and the typed input take focus on mount.
- Link-name collisions: `flashcards.spec.ts` finds links named `food` (`:14`), `Study` (`:23`, `:177`), `Gender drill` (`:24`, `:183`) and `Settings` (`:215`), all by substring. "Back to home" contains none of them. `home.spec.ts` runs on `/` only, which the layout does not wrap. `flashcards.spec.ts:172` asserts `getByRole('listitem')` on the deck page, so the link must not be a list item.
- `e2e/a11y.spec.ts:13-28` already scans `/flashcards`, `/flashcards/a1-food`, the study page and the gender page.
- The fixture food deck has 3 words (Brot, Milch, trinken), so 6 cards with fronts `das Brot`, `die Milch`, `trinken`, `bread`, `milk`, `to drink` (`e2e/content/a1/words/food.json`).

## Decisions

1. **Home link on the flashcards pages only** (user's answer). Not on `/`, grammar or settings.
2. **One `src/routes/flashcards/+layout.svelte`** renders the link, then the page. No per-page copies.
3. **Link text "Back to home"**, placed first on the page, before the `<h1>` (user's answer). It is a bare `<p><a href={resolve('/')}>` and not a list item or `<nav>`, so the deck page's `listitem` assertion is unaffected. It is not auto-focused, so the controls that take focus on mount behave as before. It is the first Tab stop on pages that auto-focus nothing, and the gender keyboard test changes to match (a real focus-order change, not a test bent to fit code).
4. **The 404 gets the link too** (user's answer): add `src/routes/flashcards/+error.svelte` that renders the root error component, so the flashcards layout wraps it. Its `<title>` and heading stay the root's ("Page not found – German Review"), because `flashcards.spec.ts` and the a11y title convention rely on them.
5. **Keep the repeats** (user's answer). No scheduling or session change.
6. **The progress line reads "N cards left"** (`1 card left` for one), from `session.queue.length`, shown while a card is on screen, in `<p data-testid="progress">` outside the `role="status"` region so it is not announced on every grade. It includes the card on screen. Rationale: it only falls when a card leaves, so a repeat visibly does not move it, which answers "why is this card back". "Card 3 of 10" was rejected: with repeats the position is ambiguous and can seem to go backwards.
7. **During typed feedback the line keeps the pre-grade count.** `checkTyped` keeps the old `session` until Next (`study/+page.svelte:129-135`); the card is still on screen, which is consistent with "includes the current card".
8. **The line counts the whole session, including due cards**, not only new ones. A "10 new" count would not match the screen once due cards are queued.
9. **Flashcards study only; grammar practice does not get the line.** The user raised it for cards, and a grammar session is at most 5 points. Adding it later is cheap (`GrammarPractice` uses the same generic `Session`). The user can override at approval.
10. **Extract `plural` to `src/lib/plural.ts`** (with a unit test) rather than copy it; the home page imports it.

## Cycles (one commit each, suite green at every commit)

1. **Back-to-home link on the flashcards pages, including the 404.** Failing e2e in `e2e/flashcards.spec.ts`, parametrised over `/flashcards`, `/flashcards/a1-food`, `/flashcards/a1-food/study`, `/flashcards/a1-food/gender` and `/flashcards/zz-nope`: a link "Back to home" is visible and clicking it shows the home dashboard. Guard in `e2e/home.spec.ts` (no red): `/` has no "Back to home" link. Change: new `src/routes/flashcards/+layout.svelte` (children snippet, `<p><a>` first) and `src/routes/flashcards/+error.svelte` (renders the root error component). The gender-drill keyboard test (`keyboard.spec.ts:99-102`) changes in the same commit: the first Tab focuses "Back to home", then `der`, `die`, `das`. Add an a11y row for `/flashcards/zz-nope` titled "Page not found – German Review", loaded on the heading. Files: the layout, the error page, `flashcards.spec.ts`, `home.spec.ts`, `keyboard.spec.ts`, `a11y.spec.ts`. Run the new e2e 10×.
2. **Share `plural`.** Failing unit test `src/lib/plural.test.ts`: `plural(1, 'card')` is `1 card`; `plural(0, 'card')` and `plural(6, 'card')` take the `s`. Change: move the function to `src/lib/plural.ts`, import it in `src/routes/+page.svelte`. The home specs guard the behaviour. Files: `plural.ts`, its test, `+page.svelte`.
3. **"N cards left" on the study screen.** Failing e2e in `e2e/flashcards.spec.ts` (fixture food deck), waiting for the front to change before each "unchanged" assertion so none passes vacuously:
   - Start: `progress` reads "6 cards left".
   - Reveal, Good on `das Brot`; wait for `front` to read `die Milch`; still "6 cards left" (Brot came back).
   - Reveal, Easy on `die Milch`: "5 cards left". Easy on `trinken`, `bread`, `milk`: "4", "3", "2". After the last Easy (`to drink`) the line reads "1 card left" with `das Brot` on screen again.
   - Reveal, Good on `das Brot`: the finished screen shows "7 reviewed" (as `flashcards.spec.ts:79-93`) and `progress` has count 0.
   - After `page.reload()` the empty screen shows "Nothing to study" and `progress` has count 0.
   Change: `<p data-testid="progress">` in the `{:else if card}` branch of `[deck]/study/+page.svelte`, using `plural` and `session.queue.length`. Files: the page, the spec. Run the new e2e 10×.
4. **Docs.** AGENTS.md: the flashcards layout and its `+error.svelte` and why the 404 needs the error file; the link is the first Tab stop on flashcards pages; what the progress line counts (includes the current card, stale during typed feedback, flashcards only); `plural.ts`. No new a11y scan beyond cycle 1's 404 row: the existing study and finished-session scans cover the line.

## Tests touched by user-visible text

- `e2e/keyboard.spec.ts:99-102`: **changes** (cycle 1), because the new link is the first Tab stop on the gender drill. The study-page keyboard tests are unchanged; re-run.
- `e2e/flashcards.spec.ts:14,23,24,177,183,215`: link lookups by `food`, `Study`, `Gender drill`, `Settings` (substring); "Back to home" matches none. `:172`: `listitem` on the deck page, unaffected because the link is a `<p>`. Re-run, unchanged.
- `e2e/flashcards.spec.ts:27-31`: the unknown-slug "Page not found" assertions must still hold with the flashcards error wrapper.
- `e2e/home.spec.ts:7,15,23,62,66,80,94,95,120,125`: home link lookups, on `/` only, which the new layout does not wrap. Unchanged.
- `e2e/a11y.spec.ts`: titles unchanged; axe scans the new link and line on existing pages; one new row for the 404.
- Every study-screen text assertion (`front`, `back`, `feedback`, `reviewed`) is by test id and unaffected by the new `progress` test id.

## Deviations
