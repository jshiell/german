# German review site

Text-only German review site (A1–B2): flashcards and grammar gap exercises. Roadmap: `docs/plans/1-german-review-site.md`. SvelteKit 3 SPA, local-first, no server in v1.

## Verify gate

`npm run verify` is the only gate (no hosted CI). It runs, in order, and stops at the first failure:

1. `npm run lint` — ESLint and Prettier check
2. `npm run check` — `svelte-kit sync` then `svelte-check`
3. `npm test` — Vitest unit tests
4. `npm run validate-content` — validates and lints `content/` and `e2e/content/`
5. `npm run test:e2e` — builds once with `CONTENT_DIR=e2e/content`, then Playwright against the built `build/` served by `sirv-cli` with `200.html` as the single-page fallback

`npm run format` rewrites formatting.

`npm test` also checks that the file paths, identifiers, test ids and class and attribute selectors that this file and `docs/agents/` put in backticks exist in the source, and that this file names every file there. A name that has no source file goes in the allowlist in `src/lib/agents-doc.ts`, with its reason.

## Area rules

Read the file for an area before planning or changing it. More than one row can apply.

| Before planning or changing                                                                                                                                       | Read                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `content/`, `e2e/content/`, `src/lib/content/`, `scripts/`                                                                                                        | `docs/agents/content.md`              |
| `src/lib/progress/`, `src/lib/marking/`, `src/lib/time/`, `src/routes/settings/`, or anything stored, exported, dated or marked                                   | `docs/agents/progress-and-marking.md` |
| `src/lib/flashcards/`, `src/lib/grammar/`, `src/lib/study/`, `src/lib/scheduling/`, `src/lib/SessionDone.svelte`, `src/routes/flashcards/`, `src/routes/grammar/` | `docs/agents/study.md`                |
| Any page or layout in `src/routes/` (including `src/routes/+page.svelte`), `src/lib/stats/`, `src/lib/focus.ts`, `src/app.css`, `e2e/`                            | `docs/agents/ui.md`                   |

## Layout

- Unit tests: colocated `src/**/*.test.ts`, Vitest, `node` environment. Config is the `test` block in `vite.config.ts`.
- End-to-end tests: `e2e/*.spec.ts`, Playwright, Chromium only.
- Shared code lives in `src/lib` and is imported as `#lib/<file>.ts` (extension required). `src/lib/levels.ts` owns the CEFR level list; import it, never redefine it.
- The app is an SPA (`ssr = false` in `src/routes/+layout.ts`). The host must serve `200.html` for unknown paths.
- `@types/node` is installed and `tsconfig.json` sets `types` to `["$app/types", "node"]`; keep `$app/types` or Kit warns. `scripts/*.ts` run on Node directly, so use only erasable TypeScript syntax.

## SvelteKit 3 names

SvelteKit 3 differs from 2. Use `#lib`, not `$lib`; `$app/env`, not `$app/environment`; Kit and adapter options live in `vite.config.ts`, there is no `svelte.config.js`; `tsconfig.json` extends `$app/tsconfig`.

## Pins

- Node 26 (`mise.toml`, `engines.node`). `ts-fsrs` is pinned exactly (6.0.1) and needs Node 24 or later; its scheduling output is pinned by the tests, so review a bump deliberately.
- `typescript@~6.0`: 7.0.x is outside the peer ranges of SvelteKit 3.5, typescript-eslint 8.75 and svelte-check 4.7.
- `@playwright/test` 1.66.0 needs Chromium build 1259. Install it with `npx playwright install chromium` outside the sandbox.

## Sandbox limits

- `mise` cannot run in the sandbox (its global config symlinks to an ungranted path), so `mise.toml` is written but unexercised there. Scripts use the Node on PATH.
- `~/.npm` is read-only. Install with `npm_config_cache=<scratch dir>`.
- Browsers must already be installed in `~/.cache/ms-playwright`; the sandbox cannot be relied on to download them.
