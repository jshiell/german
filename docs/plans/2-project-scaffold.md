# Plan 2: Project scaffold and tooling (module 1 of plan 1)

Implements module 1 of `docs/plans/1-german-review-site.md`. Scaffold only: no learning features.

## Problem

Plan 1, module 1 asks for the project scaffold: `mise.toml` pinning Node, SvelteKit with `adapter-static` (static mode decided here), Vitest, Playwright, lint, `svelte-check`, and an `AGENTS.md` that declares the verify gate (`docs/plans/1-german-review-site.md`, Cycles §1 and Decisions 1, 4, 7, 17).

Step 1 findings:
- The repo has one commit (`cc819bd`) containing only `docs/plans/1-german-review-site.md`. No `AGENTS.md`/`CLAUDE.md`, no code, no tests, no `package.json`. There are no existing tests and no user-visible strings to pin.
- Plan 1 is the only house-format example; this plan follows its layout.
- Environment: Node v26.15.0 is installed and on PATH; `pnpm` and `corepack` are not installed, so the package manager is npm. Playwright's cache holds `chromium-1255` and `chromium_headless_shell-1255` under `~/.cache/ms-playwright`.
- `mise` cannot run here: `~/.config/mise/config.toml` is a symlink to `/home/jsh/dotfiles/mise/config.toml`, which the sandbox does not grant (`nono why`: `path_not_granted`). `mise.toml` is written but cannot be exercised in this sandbox; the gate runs on the Node already on PATH.

**SvelteKit 3 differs from SvelteKit 2** (verified against `svelte.dev/docs/kit/migrating-to-sveltekit-3`):
- `svelte.config.js` is no longer supported; options and the adapter are passed to the `sveltekit()` Vite plugin in `vite.config.ts`, and former `config.kit.*` options are top-level plugin options.
- The `$lib` alias is no longer generated. Declare `#lib` in the `imports` field of `package.json` and write module extensions (`#lib/levels.ts`).
- `tsconfig.json` must extend `$app/tsconfig` (not `./.svelte-kit/tsconfig.json`) and define its own `include` and `exclude`.
- `$app/environment` is now `$app/env`.
- The guide does not say whether `svelte-kit sync` is still needed before `svelte-check` (unverified; cycle 1 checks by running).

**Versions and engines** (verified with `npm view` using a scratch cache; the default cache is read-only here):

| Package | Version | Engine / peers |
|---|---|---|
| `@sveltejs/kit` | 3.5.2 | node >=22.17; peers `vite ^8.0.12`, `svelte ^5.57.1`, `typescript ^6.0.0 \|\| ^7.1.0`, `@sveltejs/vite-plugin-svelte ^7.0.0` |
| `@sveltejs/adapter-static` | 4.0.1 | peer `@sveltejs/kit ^3.0.0-next.0` |
| `@sveltejs/vite-plugin-svelte` | 7.3.3 | peers `vite ^8`, `svelte ^5.46.4` |
| `svelte` | 5.60.2 | node >=18 |
| `vite` | 8.4.2 | node ^20.19.0 \|\| >=22.12.0 |
| `vitest` | 5.1.2 | node ^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0; peer `vite ^6.4 \|\| ^7 \|\| ^8` |
| `@playwright/test` | 1.66.0 | node >=20 |
| `eslint` | 10.16.0 | node ^20.19.0 \|\| ^22.13.0 \|\| >=24 |
| `typescript-eslint` | 8.75.0 | peers `eslint ^8.57 \|\| ^9 \|\| ^10`, `typescript >=4.8.4 <6.1.0` |
| `svelte-check` | 4.7.9 | peers `svelte ^4 \|\| ^5`, `typescript ^5 \|\| ^6` |
| `typescript` | latest is 7.0.2; 6.0.3 exists | see below |
| `sirv-cli` | 3.0.1 | static server for e2e |
| `ts-fsrs` | 6.0.1 | node >=24 (not installed here; confirms the Node pin) |

`typescript@latest` (7.0.2) is outside Kit's range (`^6.0.0 || ^7.1.0`), typescript-eslint's (`<6.1.0`) and svelte-check's (`^5 || ^6`). Only the 6.0.x line satisfies all three, so the plan pins `typescript@~6.0`.

Reported by the plan reviewer from source, not checked by me (labelled as such):
- Playwright 1.66.0 expects Chromium revision 1259; revision 1255 belongs to 1.65.1 (`browsers.json` at those tags). Cycle 3 depends on this.
- `vite preview` serves from `.svelte-kit/output` and never uses `build/200.html`, so an unknown path returns 404 (`packages/kit/src/exports/vite/preview/index.js`, `respond.js`). Not traced into `respond_with_error`.

Unverified assumptions (each cycle that relies on one verifies it by running it):
- How `svelte-check` 4.7.9 finds Kit config in `vite.config.ts` with no `svelte.config.js`, and whether `svelte-kit sync` must run first.
- Whether Vitest 5 and TypeScript resolve `#lib/*.ts` imports with the extension.
- The `sirv-cli` flag form for single-page fallback (`--single 200.html`).
- Whether Prettier 3 checks `package-lock.json` and whether `eslint .` ignores build output (flat config does not read `.gitignore`).

## Decisions

1. **Static mode: SPA with fallback page** (user-approved). Root `+layout.ts` sets `ssr = false`; `adapter-static` writes `200.html`, configured in `vite.config.ts` as `sveltekit({ adapter: adapter({ fallback: '200.html' }) })`. All data is browser-side. The deploy host must serve the fallback for unknown paths (module 9).
2. **Node 26 pinned in `mise.toml`** (user-approved). Installed and within every engine range. `mise.toml` is not executed in this sandbox.
3. **Package manager: npm**, with a committed `package-lock.json`. `engines.node` mirrors the pin.
4. **Hand-written scaffold, not `sv create`.** Small commits, no demo content to delete.
5. **Lint and format: ESLint flat config (typescript-eslint, eslint-plugin-svelte) plus Prettier (prettier-plugin-svelte).** Both lint plugins list ESLint 10 in their peers (reviewer, from the registry). Biome's Svelte support is partial.
6. **TypeScript pinned `~6.0`, `strict: true` plus `noUncheckedIndexedAccess`.** See Problem for why 7.x is excluded.
7. **Test layout:** unit tests colocated as `src/**/*.test.ts`, run by Vitest in the `node` environment with `test.include: ['src/**/*.test.ts']` set in `vite.config.ts`; end-to-end tests in `e2e/`, run by Playwright with `testDir: 'e2e'`, Chromium only. Each runner's include prevents it picking up the other's files.
8. **First real unit: the CEFR level list** (`src/lib/levels.ts`, imported as `#lib/levels.ts`): `LEVELS = ['A1','A2','B1','B2']` and `isLevel`. Plan 1's modules 2, 3 and 6 need the level type; this gives Vitest a real red test. Later modules import it and do not redefine it.
9. **Placeholder home page:** an `<h1>German Review</h1>` and the four levels as a list. No navigation or styling system yet.
10. **E2E serves the built static site.** Playwright's `webServer` runs `sirv-cli` over `build/` with a single-page fallback to `200.html`, so tests exercise the artefact that gets deployed, not Kit's `vite preview` (which returns 404 for unknown paths). `sirv-cli` is a dev dependency. Chosen without asking: it does not change what gets built.
11. **Build once per run.** `test:e2e` = `npm run build && playwright test`; the `webServer` only serves `build/`. `verify` = `npm run lint && npm run check && npm test && npm run test:e2e`. Plan 1 adds `validate-content` in module 2.
12. **Playwright 1.66.0, with Chromium installed by the user** (user-approved, over pinning 1.65.1). Prerequisite for cycle 3: you run `npx playwright install chromium` in your own terminal, so that `chromium-1259` exists under `~/.cache/ms-playwright`. Cycle 3 stops and asks if it does not.
13. **Our own error page.** `src/routes/+error.svelte` shows "Page not found" for a 404 (user-approved), so the deep-link test pins our text rather than Kit's default.
14. **Cycle 3 replaces plan 1's scaffold gate.** Plan 1 said module 1's gate is "a Playwright check that `/` renders". Here that check arrives in cycle 3, after the Vitest cycle. Cycle 1 itself is gated by install, `check` and `build`.
15. **`$app/env` and `#lib` are recorded in `AGENTS.md`** so later module plans do not use SvelteKit 2 names (`$app/environment`, `$lib`).
16. **No hosted CI** (plan 1, Decision 17); `verify` is the only gate, declared in `AGENTS.md`.
17. **Known sandbox limits go in `AGENTS.md`:** `mise` cannot run; npm needs `--cache` outside `~/.npm`; Playwright browsers must be installed by the user.

## Cycles (one commit each, suite green at every commit)

Cycle 1 is a scaffold, exempt from red-first (flagged: no behaviour yet).

1. **Scaffold (exempt from red-first; no behaviour).**
   - Gate instead of a failing test: `npm install` succeeds, then `npm run check` and `npm run build` pass, and `build/200.html` exists (checked by hand; cycle 4 turns the fallback into a test).
   - Change: `mise.toml` (`node = "26"`); `package.json` (`engines`, `imports` `{"#lib/*": "./src/lib/*"}`, scripts `dev`, `build`, `preview`, `check`; `typescript@~6.0` pinned; `check` is `svelte-kit sync && svelte-check` if cycle 1 shows sync is needed); `vite.config.ts` with the `sveltekit()` plugin and adapter (Decision 1); `tsconfig.json` extending `$app/tsconfig` with explicit `include` (`src`, `e2e`, config files) and `exclude`, strict (Decision 6); `src/app.html`; `src/routes/+layout.ts` (`ssr = false`); minimal `src/routes/+page.svelte` (`<h1>German Review</h1>`); `.gitignore` (`node_modules`, `.svelte-kit`, `build`, `test-results`, `playwright-report`); `package-lock.json`. No `svelte.config.js`.
   - Files: those above.
   - Unverified, resolved here by running: where `svelte-check` finds config; whether sync is needed; adapter option names.

2. **Vitest wired, with the first real unit: levels.**
   - Failing test (`src/lib/levels.test.ts`): `LEVELS` equals `['A1','A2','B1','B2']` in order; `isLevel('B2')` is true; `isLevel('C1')` and `isLevel('b2')` are false. It imports `#lib/levels.ts`, which does not exist, so it is red first.
   - Minimal change: `levels.ts` with `LEVELS`, a `Level` type derived from it, and `isLevel`. The `test` block in `vite.config.ts` (`include: ['src/**/*.test.ts']`, `environment: 'node'`) and the `test` script and `vitest` dev dependency go in the same commit, since the test cannot run without them.
   - Files: `vite.config.ts`, `package.json`, `src/lib/levels.ts`, `src/lib/levels.test.ts`.
   - Unverified, resolved here by running: that `#lib/levels.ts` resolves under Vitest 5 and `svelte-check`.

3. **Playwright wired, with the home-page test.**
   - Prerequisite: the user has run `npx playwright install chromium` (Decision 12). If `chromium-1259` is missing, stop and ask.
   - Failing test (`e2e/home.spec.ts`): `/` has a level-one heading "German Review" and the list items are exactly `['A1','A2','B1','B2']`. With the cycle 1 page the heading passes and the list is missing, so it is red on the list.
   - Minimal change: `+page.svelte` renders `LEVELS` from `#lib/levels.ts`. `playwright.config.ts` (`testDir: 'e2e'`, Chromium only, `webServer` serving `build/` with `sirv-cli` and fallback `200.html`; `--single 200.html` form to be confirmed), `test:e2e` script (`npm run build && playwright test`), and the `@playwright/test` and `sirv-cli` dev dependencies are added with the test.
   - Files: `playwright.config.ts`, `e2e/home.spec.ts`, `src/routes/+page.svelte`, `package.json`.

4. **Deep links load the app via the fallback page.**
   - Failing test (`e2e/deep-link.spec.ts`): visiting `/flashcards/a1-food` returns status 200 and shows the text "Page not found". Red first: no error page exists, so Kit's default error text appears instead.
   - Minimal change: `src/routes/+error.svelte` rendering "Page not found" when the status is 404. This pins Decision 1 (SPA fallback) so later modules cannot break it.
   - Files: `e2e/deep-link.spec.ts`, `src/routes/+error.svelte`.

5. **Lint and format.**
   - Failing test: none in the suite (config cycle). Gate: `npm run lint` passes on the repo as it stands; as a one-off check (not committed), a planted unused variable and a mis-formatted line each make it fail.
   - Change: ESLint flat config with typescript-eslint and eslint-plugin-svelte, with explicit `ignores` for `build/`, `.svelte-kit/`, `test-results/`, `playwright-report/` (flat config does not read `.gitignore`); Prettier config with the Svelte plugin; `.prettierignore` including `package-lock.json`; `lint` script (`eslint .` plus `prettier --check .`) and `format` script (`prettier --write .`). Fix whatever the first run flags in earlier files within this commit.
   - Files: `eslint.config.js`, `.prettierrc`, `.prettierignore`, `package.json`.

6. **Verify gate and `AGENTS.md`.**
   - Failing test: none (docs and config cycle). Gate: `npm run verify` runs lint, check, test, test:e2e in order and exits 0 on the final tree; it exits non-zero when the cycle 2 test is temporarily broken (one-off check, not committed).
   - Change: `verify` script (Decision 11); `AGENTS.md` declaring the gate and commands, the Node pin, the `typescript@~6.0` pin and why, Playwright 1.66.0 and the Chromium prerequisite, the test layout (Decision 7), the `#lib` and `$app/env` names (Decision 15), and the sandbox limits (Decision 17).
   - Files: `package.json`, `AGENTS.md`.

## Tests touched by user-visible text

None existing. New tests that pin user-visible text, all added in this plan:
- `e2e/home.spec.ts`: heading "German Review" and the four level labels (cycle 3).
- `e2e/deep-link.spec.ts`: the message "Page not found" (cycle 4).

## Deviations

- Commit `b068276` (cycle 5): added `docs` to `.prettierignore`, which the plan did not list, so Prettier does not rewrite plan markdown.
- Commit `3f4342d` (cycle 1): `check` keeps `svelte-kit sync` before `svelte-check`; whether it is strictly needed was not tested.

