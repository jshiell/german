# Plan 60: Let tools enforce the written rules

Branch `plan-60-lint-written-rules`.

## Problem

R7 in `docs/todo.md`: three written rules have nothing that checks them.

- App code must not import `load.ts` (`AGENTS.md:26`). `eslint.config.js` has no import rule. `load.ts` is imported by `src/lib/content/vite-plugin.ts:4`, `scripts/` and tests only; `vite-plugin.ts` is imported by `vite.config.ts:4` and tests only.
- App code must not call `Date.now()` or `new Date()` for scheduling or reminders (`AGENTS.md:30`). The one `Date.now()` in app code is `src/lib/time/clock.ts:6`. Every other `new Date` in app code takes an argument (`src/routes/settings/+page.svelte:93`, `src/lib/scheduling/`, `src/lib/time/day.ts:30`). The one bare `new Date()` is in the test support file `src/lib/progress/store.contract.ts:291`.
- A grammar point with id `practice` would be shadowed by the `/grammar/practice` route, and the validator accepts it (`docs/agents/study.md:16`; `src/lib/content/schema.ts:141-142`). No content or fixture uses that id.

Checked by spike with the installed ESLint: `no-restricted-imports` with a `regex` pattern reports static imports and re-exports but not `import()`; `no-restricted-properties` reports `Date.now` in `.ts`, in Svelte scripts and in templates; the selectors `NewExpression[callee.name='Date'][arguments.length=0]` and `CallExpression[callee.name='Date']` report `new Date()`, `new Date` and `Date()` and not `new Date(1)`. `new ESLint().lintText` with a made-up `filePath` under `src/` runs inside Vitest.

## Decisions

1. **Both `Date.now()` and a bare `new Date()` or `Date()` are blocked** (user). `AGENTS.md:30` bans these for scheduling or reminders; lint bans every one in app code, and no app code needs one today.
2. **`load.ts` and `vite-plugin.ts` are blocked** (user), so the plugin is not a way in. Blocking `node:` imports was rejected.
3. **Only the three rules** (user). No check for SvelteKit 2 names or other written rules.
4. **The rules cover `src/**`.** `scripts/`, `e2e/` and `vite.config.ts` are not app code. Test files (`*.test.ts`) and test support (`*.contract.ts`) are exempt. `vite-plugin.ts` is exempt from the import rule only, `clock.ts` from the clock rules only.
5. **The lint rules have tests**, running the real `eslint.config.js` through ESLint's API, so a later config edit that drops or overrides a rule fails `npm test`.
6. **Not caught: `import()` of the loader, `globalThis.Date.now()`, and reading files.** None occurs in app code, and a selector for `import()` would share `no-restricted-syntax` with the clock rule, where one config block overrides another.
7. **The `practice` check is in the schema, not the lint tier**, so the dev server and the build fail too: a shadowed point is broken, not unfinished.

## Cycles (one commit each, suite green at every commit)

1. **Reject the point id `practice`.** Test: in `src/lib/content/validate.test.ts`, a file `a1/grammar/practice.json` holding `seinPoint` with id `practice` gives one error at path `id`. Change: in `src/lib/content/schema.ts`, `GrammarPointSchema.id` refines `id` to reject `practice`, with the message `"practice" is the mixed practice page, so a point may not use it`. Remove the "Grammar" section of `docs/agents/study.md`, whose only line is this gap. Files: those three.
2. **Block the loader in app code.** Test: new `src/lib/eslint-config.test.ts`. Its helper lints source text under a made-up path, fails on any message with `ruleId === null` (a parse error or an ignored path), and keeps the `no-restricted-*` messages. The `describe` has a timeout of 30 seconds, because the first call loads the config.
   - Red, must report: `#lib/content/load.ts` from `src/lib/x.ts`; `./load.ts` re-exported from `src/lib/content/x.ts`; `#lib/content/vite-plugin.ts` from a Svelte script in `src/routes/x.svelte`; the loader from `src/lib/time/clock.ts`.
   - Guards, must not report: the loader from `src/lib/content/vite-plugin.ts`, `src/lib/x.test.ts`, `src/lib/x.contract.ts` and `scripts/x.ts`; `virtual:content` and `#lib/content/schema.ts` from `src/lib/x.ts`.

   Change: in `eslint.config.js`, a block for `src/**` ignoring `**/*.test.ts`, `**/*.contract.ts` and `src/lib/content/vite-plugin.ts`, with `no-restricted-imports` and the pattern `(^|/)(load|vite-plugin)(\.ts)?$`; the message says to use `virtual:content`. Run `npm run lint` and `npm run check`. Files: the new test, `eslint.config.js`.
3. **Block wall-clock reads in app code.** Test: in the same file.
   - Red, must report: `Date.now()`, `new Date()` and `Date()` in `src/lib/x.ts`; `Date.now()` in a Svelte template; `Date.now()` in `src/lib/content/vite-plugin.ts`.
   - Guards, must not report: `new Date(1)`; `Date.now()` in `src/lib/time/clock.ts`; `new Date()` in `src/lib/x.test.ts` and `src/lib/x.contract.ts`.

   Change: a second block for `src/**` ignoring `**/*.test.ts`, `**/*.contract.ts` and `src/lib/time/clock.ts`, with `no-restricted-properties` and `no-restricted-syntax`; the message says to take a `Clock` or `now`. Run `npm run lint` and `npm run check`. Files: the test, `eslint.config.js`.
4. **Docs.**
   - `AGENTS.md:26`: add that `npm run lint` blocks static imports of `load.ts` and `vite-plugin.ts` in app code. It checks neither file reading nor `import()`.
   - `AGENTS.md:30`: add that `npm run lint` blocks every `Date.now()`, `new Date()` and `Date()` in app code outside `clock.ts`.
   - `docs/todo.md`: remove R7 and the "Suggested order: R7 and R8 as one plan." line.

   Then run `npm run verify`.

## Tests touched by user-visible text

None. The only new strings are the validator and lint messages.

## Deviations
