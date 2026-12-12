# Plan 9: Accessibility, PWA decision, deployment (module 9 of plan 1)

Implements module 9 of `docs/plans/1-german-review-site.md`: axe checks on each main page, a keyboard-only run through a flashcard and a grammar session, the PWA install decision, and static-host config. One new devDependency (`@axe-core/playwright`), no schema or store change.

## Problem

Plan 1 module 9 asks for: axe via Playwright passing on each main page; a keyboard-only run through a flashcard and a grammar session; fixes found; the PWA install decision (decision 16, Safari storage wipe); static-host config with the right `trailingSlash`.

Step 1 findings:

- **Axe spike (throwaway, not committed).** `@axe-core/playwright` 4.14.1 (peer `playwright-core >= 1.0.0`, read with `npm view`) run against the e2e build, each page in its first loaded state. Every one of 11 paths (the 10 routes `/`, `/settings`, `/flashcards`, `/flashcards/a1-food`, `.../study`, `.../gender`, `/grammar`, `/grammar/e2e-haben`, `.../practice`, `/grammar/practice`, and the 404 `/zz-nope`) reports exactly `document-title`, `landmark-one-main` and `region`, and nothing else. The cause is structural: there is no `src/routes/+layout.svelte` (only `+layout.ts` with `ssr = false`), no `<main>`, and no `<title>` anywhere.
- Only the first loaded state was scanned, after a fixed wait. Interactive states are unscanned (Cycle 4).
- **Site navigation does not exist.** A nav on every page would add links named Flashcards, Grammar and Settings next to the home page's own, and `e2e/home.spec.ts:6,14,22` look those up by case-insensitive substring in strict mode. So this plan adds no nav (Decision 4).
- **Keyboard flow (review-verified reading of the pages).** `src/routes/flashcards/[deck]/study/+page.svelte` swaps controls in place: Reveal is replaced by the grade group (lines 125-134), the typed form by feedback and a Next button (108-124), and after a grade `advance()` sets `revealed = false` (69-74), so Reveal returns for the next card. `GrammarPractice.svelte` swaps between the form or option group and the feedback block with its Next button (110-124). The gender drill (`flashcards/[deck]/gender/+page.svelte`) swaps the article group for feedback plus Next. When the focused element is removed, focus falls to `body`. Each answer, check and grade awaits an IndexedDB save before the swap, so a keypress sent too early lands on `body`.
- **Feedback is not announced.** Feedback paragraphs (`data-testid="feedback"`) are plain `<p>` elements inside `{#if feedback}` blocks. There is no `role="status"` or `aria-live` in `src` (only `role="alert"` for store errors).
- **`trailingSlash`.** It is a page option exported from a `+layout`/`+page` module, not a Kit config key (`node_modules/@sveltejs/kit/src/exports/vite/index.js:42`), and the default is `'never'` (`src/runtime/server/respond.js:292`). Spike: with the e2e build behind `sirv --single 200.html`, `/settings/` loads and the client URL becomes `/settings`. The behaviour is already right; the plan makes it explicit and pins it.
- **Build output.** The static build writes `build/200.html` and `build/_app`, no prerendered pages (`ssr = false`, `adapter({ fallback: '200.html' })`, `vite.config.ts:8`). Any host must rewrite unknown paths to `/200.html`. Because the client renders the 404, an unknown path answers HTTP 200 (a soft 404).
- **Install.** `~/.npm` is read-only in the sandbox (documented in AGENTS.md); installs use `npm_config_cache=<scratch>`.
- **Verified by review:** Playwright 1.66 `getByText` skips elements inside `document.head` (`shouldSkipForTextMatching` in `packages/injected/src/selectorUtils.ts`), so a `<title>` containing "Page not found" does not break `getByText('Page not found')` at `e2e/deep-link.spec.ts:7`, `flashcards.spec.ts:29`, `grammar.spec.ts:152`.

Unverified assumptions:

- That a Svelte action calling `element.focus()` on mount keeps focus after an `{#if}` swap. Cycles 5 to 8 decide it.
- That a `role="status"` region present before the answer is announced by common screen readers. Playwright cannot test announcement; the plan pins only the DOM.
- That Kit's route announcer (outside `<main>`) does not trip axe's `region` rule once it has text. Cycle 4 scans once after a client-side navigation to find out.
- That the Svelte `a11y_autofocus` warning fires under this repo's ESLint config (the reason for an action instead of `autofocus`).
- Host rewrite rules in `docs/deploy.md` come from host documentation, not from a deploy.
- Whether a granted `navigator.storage.persist()` exempts a site from Safari's 7-day deletion.

## Decisions

1. **Axe tooling: `@axe-core/playwright`** (`^4.14.1`, devDependency), run from e2e. Fails on any violation, no allow-list.
2. **PWA: none in v1.** No manifest, no service worker. A service worker adds cache-invalidation risk for no v1 need. `navigator.storage.persist()` and the export reminder (after 14 days without an export) mitigate the Safari storage wipe (decision 16) but cannot recover data Safari has already deleted after 7 days without use; the export file stays the only backup. Recorded in `docs/deploy.md`. Revisit only if offline study is wanted.
3. **Hosting: host-neutral.** No host-specific file. `docs/deploy.md` documents the one requirement (rewrite unknown paths to `/200.html` with status 200), caching advice (`200.html` short-lived or revalidated, `_app/immutable/*` cached long), the soft-404 consequence, and example rules per common host, labelled unverified. `trailingSlash = 'never'` is set explicitly in `src/routes/+layout.ts`.
4. **No site navigation, no skip link.** A shared nav would break the substring link lookups in `home.spec.ts`. The landmark fix is a `<main>` in a new root layout only.
5. **Page titles:** `<Page> – German Review` (home is `German Review`; deck, study, gender and point pages include the topic or point title; the error page uses "Page not found" or "Something went wrong"). Each route sets its own `<svelte:head><title>`.
6. **Axe scope:** the 10 routes plus the 404, each scanned only after a per-route loaded anchor (not the static `h1`, since content loads in `onMount`): `dashboard` testid on `/`; `front` on study; `lemma` on gender; `sentence` or the "Nothing to practise" text on the two practice pages; the `h1` on the static or already-loaded pages. Anchor names are confirmed against the markup in Cycle 1. Plus the interactive states in Cycle 4.
7. **Focus rule.** When an interaction replaces the control the user is on, or a page loads with one obvious primary control, focus moves there. A reusable action `focusOnMount` in `src/lib/focus.ts` does it (not `autofocus`). Targets:
   - study page: on load and after each grade, Reveal (the answer input instead when typed mode is on); after Reveal, the Good button (not Again, so a stray Enter does not record a lapse); after typed feedback, Next;
   - grammar practice: on load and after Next, the answer input of a typed gap; after feedback, Next. **Choice gaps get no auto-focus**: the first Tab enters the option group, so a stray Enter cannot submit a distractor;
   - gender drill: Next after feedback; the article group is not auto-focused, for the same reason as choice gaps.

   Every auto-focused control or group carries `aria-describedby` pointing at the content it skips (the card back, the sentence), so a screen-reader user still hears it. Keyboard tests pin this with `toHaveAccessibleDescription`.
8. **Live region.** One always-present `<div role="status">` per page, placed outside the `{#if feedback}`, holds the feedback `<p data-testid="feedback">` once there is feedback. The Next button and other feedback lines stay in their own `{#if feedback}`. Store errors keep `role="alert"`.
9. **Keyboard runs use only `page.keyboard`** after `goto`. Every key press is preceded by `await expect(target).toBeFocused()`, because saves are async and an early key lands on `body`.
10. **Out of scope:** colour-contrast tuning beyond what axe finds, reduced-motion, dark mode, a skip link, translations, mobile layout work, a nav. A violation found in Cycle 4 beyond the three known rules is fixed in that cycle unless large; then it is recorded in Deviations and raised with the user.

## Cycles (one commit each, suite green at every commit)

1. **Add axe and the landmark (red, then green).**
   - Failing test: new `e2e/a11y.spec.ts`, parametrised over the 10 routes and `/zz-nope`, each waiting for its anchor (Decision 6) before `new AxeBuilder({ page }).disableRules(['document-title']).analyze()`, expecting `violations` to equal `[]`. Red: `landmark-one-main` and `region`.
   - Change: `npm install -D @axe-core/playwright` (scratch npm cache) and a new `src/routes/+layout.svelte` rendering its children inside `<main>`.
   - Files: `package.json`, `package-lock.json`, `src/routes/+layout.svelte`, `e2e/a11y.spec.ts`.
   - `document-title` is disabled so this commit stays green; Cycle 2 removes the disable.

2. **Page titles (red, then green).**
   - Failing test: remove `disableRules`; add the expected title per path to the table (for example `/settings` → `Settings – German Review`, `/grammar/e2e-haben` → `haben in the present tense – German Review`, `/zz-nope` → `Page not found – German Review`), asserted with `toHaveTitle`. Red: `document-title` and the titles.
   - Change: `<svelte:head><title>` in the 10 `+page.svelte` files and `src/routes/+error.svelte`.
   - Guard: the three `getByText('Page not found')` tests pass unchanged (verified premise).
   - Files: the route files, `e2e/a11y.spec.ts`.

3. **Explicit `trailingSlash` (guard).**
   - Test: in `e2e/deep-link.spec.ts`, `goto('/settings/')` ends at URL `/settings` with the Settings heading visible. It passes before the change, so it pins the setting.
   - Change: `export const trailingSlash = 'never';` in `src/routes/+layout.ts`.
   - Files: `src/routes/+layout.ts`, `e2e/deep-link.spec.ts`.

4. **Axe on interactive states (guard unless a violation is found).**
   - Test: axe (no disabled rules) in: study card front, card revealed with the grade group, typed en-de card with feedback, study session done, grammar typed gap, grammar feedback with explanation, grammar choice options, grammar session done, gender drill with feedback, home with a level chosen, settings after "Level saved", settings after a failed import ("Import failed"), and one scan after a client-side link click (home to Settings) to exercise Kit's route announcer.
   - Change: none expected; a violation is fixed here and recorded in Deviations.
   - Files: `e2e/a11y.spec.ts`, plus the fixed component if any.

5. **Keyboard-only flashcard session (red).**
   - Failing test: new `e2e/keyboard.spec.ts`. `goto('/flashcards/a1-food/study')` directly (no setup). Assert Reveal is focused on load, with no Tab. Loop until the summary: `Enter` (Reveal) → Good focused, with accessible description equal to the card back → `Enter` → next Reveal focused. Expect `12 reviewed`. Red: after Reveal and after each grade, focus is `body`.
   - Change: `src/lib/focus.ts` (`focusOnMount`); applied to Reveal and Good on the study page; `aria-describedby` from the focused controls to the card.
   - Files: `src/lib/focus.ts`, `src/routes/flashcards/[deck]/study/+page.svelte`, `e2e/keyboard.spec.ts`.

6. **Keyboard-only grammar session (red).**
   - Failing test: `/grammar/e2e-sein/practice`. The answer input is focused on load with the sentence as its description; type `bin`, `Enter`, Next focused, `Enter`. The choice item shows with nothing focused; `Tab` once enters the option group (first option `bin`), `Tab` three more times reaches `bist`, `Enter`, feedback "Correct", Next focused, `Enter`, `2 reviewed`. Red: focus is lost after each swap.
   - Change: `focusOnMount` on the typed input and Next in `GrammarPractice.svelte`; `aria-describedby` from the input and the option group to the sentence.
   - Files: `src/lib/grammar/GrammarPractice.svelte`, `e2e/keyboard.spec.ts`.

7. **Keyboard-only typed flashcards (red).**
   - Failing test: on the study page, `Space` on the Typed checkbox (tabbed to), then through to the en-de cards: type `Brot`, `Enter`, Next focused, `Enter`, the next card's input focused. Red: Next and the next input are not focused.
   - Change: `focusOnMount` on the typed input and on Next in the typed feedback.
   - Files: `src/routes/flashcards/[deck]/study/+page.svelte`, `e2e/keyboard.spec.ts`.

8. **Keyboard-only gender drill (red).**
   - Failing test: in `/flashcards/a1-food/gender`, `Tab` to the article group, `Enter` on an article, feedback shown, Next focused, `Enter`, next word shown. Red: Next is not focused.
   - Change: `focusOnMount` on Next; `aria-describedby` on the article group.
   - Files: `src/routes/flashcards/[deck]/gender/+page.svelte`, `e2e/keyboard.spec.ts`.

9. **Announce grammar feedback (red).**
   - Failing test: in `e2e/grammar.spec.ts`, `getByRole('status')` is attached and empty before the answer, then contains "Correct" after it.
   - Change: the always-present `<div role="status">` (Decision 8) wrapping only the feedback `<p>` in `GrammarPractice.svelte`.
   - Files: `src/lib/grammar/GrammarPractice.svelte`, `e2e/grammar.spec.ts`.

10. **Announce flashcard feedback (red).**
    - Failing test: the typed flashcard test in `e2e/flashcards.spec.ts` asserts the same status behaviour.
    - Change: the status wrapper on the study page.
    - Files: `src/routes/flashcards/[deck]/study/+page.svelte`, `e2e/flashcards.spec.ts`.

11. **Announce gender feedback (red).**
    - Failing test: the gender drill test in `e2e/flashcards.spec.ts` (or its gender spec) asserts the same.
    - Change: the status wrapper on the gender page.
    - Files: `src/routes/flashcards/[deck]/gender/+page.svelte`, the spec that covers the drill.

12. **Deployment notes and the PWA decision (docs).**
    - No test.
    - Change: `docs/deploy.md` with the static-build contract (output `build/`, rewrite unknown paths to `/200.html` with status 200, `trailingSlash = 'never'`), caching advice, the soft-404 note, example rules per host labelled unverified, and the PWA decision (Decision 2). AGENTS.md gets an "Accessibility and hosting" section: the `<main>` layout, the title rule, the focus rule and `focusOnMount`, the status region, "no nav because of the link-name lookups", the axe spec as the gate, `await toBeFocused()` before each key, and a pointer to `docs/deploy.md`.
    - Files: `docs/deploy.md`, `AGENTS.md`.

13. **Determinism rerun (guard).** `npm run test:e2e -- --repeat-each=10 e2e/a11y.spec.ts e2e/keyboard.spec.ts e2e/deep-link.spec.ts e2e/grammar.spec.ts e2e/flashcards.spec.ts` (it rebuilds with the e2e content first). Fix the cause of any failure; record results in Deviations.

14. **Final verify (guard).** `npm run verify` exits 0; record the result in Deviations.

## Tests touched by user-visible text

- `e2e/deep-link.spec.ts:7`, `e2e/flashcards.spec.ts:29`, `e2e/grammar.spec.ts:152`: `getByText('Page not found')`. The title contains the same words; Playwright skips `<head>` (verified).
- `e2e/grammar.spec.ts` and `e2e/flashcards.spec.ts`: `getByTestId('feedback')` text assertions, and `grammar.spec.ts:81` (choice options order `bin, ist, seid, bist`). The feedback paragraph keeps its testid inside the status wrapper; option order is unchanged.
- `e2e/home.spec.ts:6,14,22` (link lookups) and `:31` (`getByRole('listitem')`): the reason there is no nav. The `<main>` wrapper changes none of them.
- `e2e/settings.spec.ts`: "Level saved" and import-error flows are reused by Cycle 4; unchanged.

## Deviations

- Cycle 1 (`3f72305`): the `/grammar/practice` anchor in `e2e/a11y.spec.ts` is `getByText('Choose your level')`, not the sentence. No level is stored in that test, so the page shows the prompt to choose one.
- Cycle 2 (`5c8546e`): the title test was written together with the titles and not run red first. Without titles it fails by construction.
- Cycle 4 (`2bdb233`): axe found no violations in any interactive state, so the cycle is a guard, as planned.
- Cycles 5 to 11: each red test was confirmed red against the unchanged `src` before the change. Cycles 5 to 9 reran 10 times with no failure. Cycles 10 and 11 reran the flashcards, a11y and keyboard specs 10 times with no failure (380 and 390 runs).
- Cycle 13: `npm run test:e2e -- --repeat-each=10` over the five specs passed 540 of 540.
- Audit follow-up (the commit after `14f1aae`): Reveal gained `aria-describedby="card-front"`, test-first in `e2e/keyboard.spec.ts`. The Next buttons deliberately have no description, since the status region announces their feedback; grammar's Next skips the filled sentence, translation and explanation, which is accepted. The AGENTS.md focus bullet was corrected to match. Not tested: a typed grammar gap reached after Next (the `e2e-sein` fixture goes typed, then choice). Cycle 10's status check is a new test, not an addition to the existing typed flashcard test.
- Cycle 14: `npm run verify` exited 0 (298 unit tests, 71 e2e tests).
