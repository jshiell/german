# German review site

German review site (A1–B2): flashcards, and grammar gap and word-order exercises, in text with German read aloud by the browser. Roadmap: `docs/plans/1-german-review-site.md`. SvelteKit 3 SPA, local-first; the only server code is the optional sync service in `deploy/sync/`.

## Verify gate

`npm run verify` is the only gate (no hosted CI); its steps are the `verify` script in `package.json`.

`npm test` also checks that the file paths, identifiers, test ids and class and attribute selectors that this file and `docs/agents/` put in backticks exist in the source, and that this file names every file there. A name that has no source file goes in the allowlist in `src/lib/agents-doc.ts`, with its reason.

## Area rules

Read the file for an area before planning or changing it. More than one row can apply.

| Before planning or changing                                                                                                                                                                                                                                  | Read                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| `content/`, `e2e/content/`, `src/lib/content/`, `scripts/`                                                                                                                                                                                                   | `docs/agents/content.md`              |
| `src/lib/progress/`, `src/lib/marking/`, `src/lib/time/`, `src/routes/settings/`, or anything stored, exported, dated or marked                                                                                                                              | `docs/agents/progress-and-marking.md` |
| `src/lib/flashcards/`, `src/lib/grammar/`, `src/lib/study/`, `src/lib/review/`, `src/lib/scheduling/`, `src/lib/SessionDone.svelte`, `src/routes/flashcards/`, `src/routes/grammar/`, `src/routes/review/`, `src/routes/weak-spots/`                         | `docs/agents/study.md`                |
| Any page or layout in `src/routes/` (including `src/routes/+page.svelte`), `src/lib/stats/`, `src/lib/glossary/`, `src/lib/search/`, `src/lib/speech/`, `src/lib/focus.ts`, `src/lib/WithLevel.svelte`, `src/lib/WithProgress.svelte`, `src/app.css`, `e2e/` | `docs/agents/ui.md`                   |
| `src/service-worker/`, `src/lib/offline/`, `static/`, or anything cached for offline use                                                                                                                                                                     | `docs/agents/ui.md`                   |
| `src/lib/sync/`, `deploy/sync/`, or anything sent between devices                                                                                                                                                                                            | `docs/agents/sync.md`                 |

## Rules that apply everywhere

- Never reuse a content id once it has shipped: the validator cannot see history, so this is a process rule.
- App code reads content only through `import content from 'virtual:content'` and takes its types from `src/lib/content/schema.ts`; it never imports `load.ts` or reads files. `npm run lint` blocks static imports of `load.ts` and `vite-plugin.ts` in app code; it checks neither file reading nor `import()`.
- The progress store opens only from `onMount` (via `#lib/progress/browser.ts`); never at module load. `createScheduler()` is async; create it in `onMount`, not at module load.
- Two version numbers, bumped separately: the export's `schemaVersion` (`CURRENT_SCHEMA_VERSION`, with a migration step per old version in `MIGRATIONS` in `export.ts`) and the IndexedDB version passed to `openDB` (with an `upgrade` step). A change to the stored record shape (including the shape of `schedule`) is also an export change, so it bumps both: the IndexedDB version with an `upgrade` step that rewrites rows, and `schemaVersion` with a migration step. Bump only the IndexedDB version for a change the export does not see (for example a new index). A `schemaVersion` bump also adds a sample backup of the new version under `src/lib/progress/export-samples/`; leave the older samples unchanged, as they stand for backups people already have.
- `schedule` on a record holds JSON values only (`z.json()`): no `Date`, no functions. Store dates as ISO strings or numbers.
- Code that needs the time takes a `Clock` (`src/lib/time/clock.ts`) or a plain `now` number. Library code never reads the wall clock itself, and app code does not call `Date.now()` or `new Date()` for scheduling or reminders. Do not compute days as `24 * 3600 * 1000`: local days are 23 to 26 hours long. `npm run lint` blocks every `Date.now()`, `new Date()` and `Date()` in app code outside `clock.ts`.
- `src/routes/+layout.svelte` wraps every page in one `<main>`; pages do not add their own. There is no site nav and no skip link: `home.spec.ts` finds links by substring, so a nav would break it.
- Every page and error page sets `<title>` as `<Page> – German Review` (home is "German Review"). A new route needs a row in `e2e/pages.ts`.

## Writing e2e tests

- Drive time with `page.clock`.
- Use up the allowance with `useUpAllowance` (`e2e/seed.ts`): fixed clock, `test.use({ timezoneId: 'UTC' })`, and an imported log of distinct `card:`/`point:` keys.
- A finished study or practice screen has two "Back to home" links (layout, top; `SessionDone`, bottom), so tests find the bottom one relative to the screen (`getByTestId('reviewed')` then `xpath=following::a`), never by name alone or `.last()`.
- Assert a positive "loaded" state before any zero or absence check.
- Keyboard specs (`e2e/keyboard.spec.ts`) `await expect(target).toBeFocused()` before each key press: saves are async and a key sent early lands on the body.
- Before weak spots practice, fix the draw with `fixRandom` (`e2e/seed.ts`).
- Controls that render only in some state need that state set up first (a chosen level, the `e2e-sein` choice item, a suspended card, `useUpAllowance`).

## Layout

- Shared code lives in `src/lib` and is imported as `#lib/<file>.ts` (extension required). `src/lib/levels.ts` owns the CEFR level list; import it, never redefine it. `src/lib/articles.ts` owns the article list; import it, never redefine it.
- `tsconfig.json` sets `types`; keep `$app/types` in it or Kit warns.

## SvelteKit 3 names

SvelteKit 3 differs from 2. Use `#lib`, not `$lib`; `$app/env`, not `$app/environment`; Kit and adapter options live in `vite.config.ts`, there is no `svelte.config.js`; `tsconfig.json` extends `$app/tsconfig`.

## Pins

- `ts-fsrs` is pinned exactly: the tests pin its scheduling output, so review a bump deliberately.
- `typescript@~6.0`: 7.0.x is outside the peer ranges of SvelteKit 3.5, typescript-eslint 8.75 and svelte-check 4.7.
- `@playwright/test` 1.66.0 needs Chromium build 1259. Install it with `npx playwright install chromium` outside the sandbox.

## Sandbox limits

- `mise` cannot run in the sandbox (its global config symlinks to an ungranted path), so `mise.toml` is written but unexercised there. Scripts use the Node on PATH.
- `~/.npm` is read-only. Install with `npm_config_cache=<scratch dir>`.
- Browsers must already be installed in `~/.cache/ms-playwright`; the sandbox cannot be relied on to download them.
