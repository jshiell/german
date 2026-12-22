# Plan 46: Prune AGENTS.md and split area detail into docs/agents

Item 4 of `docs/todo.md`. Branch `46-prune-and-split-agents-doc`.

## Problem

- `AGENTS.md` is 28,494 bytes (`wc -c`) and loaded in every session. Much of it restates what the code shows, and most of it matters only when working in one area.
- By section, roughly: Flashcards and scheduling 6.4 KB, Content 5.1 KB, Marking and time 3.5 KB, Styling 3.1 KB, Dashboard 2.3 KB, Progress 2.2 KB, Accessibility and hosting 1.7 KB, Grammar 1.6 KB; the rest is under 1 KB each.
- The doc check reads `AGENTS.md` only (the `describe('AGENTS.md')` block in `src/lib/agents-doc.test.ts`), so moved text would go unchecked. Paths resolve by repo-wide suffix, so moving text does not change how they resolve.
- `README.md:66` says the content rules are in `AGENTS.md`. `src/readme.test.ts:116` requires the README to link `AGENTS.md`.
- `.prettierignore` lists `docs`, so files under `docs/agents/` are not format-checked.
- There is no `CLAUDE.md` in the repo and no `docs/agents/` yet.
- Plan 42 decided not to prune for length. The user's choices below replace that.

## Decisions

1. **Prune and split.** User's choice.
2. **Test pins: keep what bites early.** User's choice. A pin stays when breaking it is not obvious until e2e fails, or would pass wrongly.
3. **No size limit; sizes are reported.** User's choice. No size test.
4. **Rules for writing e2e tests go in a short list in `AGENTS.md`.** User's choice: they apply to every area.
5. **Keep/cut rule.** Cut a statement when the file being edited shows it (not one found by searching), or when a failing unit test or validator message names the fix. Keep conventions, reasons, gotchas, invariants that span files, process rules no test sees, and the pins of decision 2. Every cut is checked against the source and listed under Cuts.

   | Verdict | Example | Reason |
   |---|---|---|
   | Cut | Route lists | The route tree shows them |
   | Cut | The value of `NEW_CARDS_PER_DAY` | The constant shows it |
   | Keep | Why `flashcards/+error.svelte` exists | The reason is not in the markup |
   | Keep | No `overflow-x: hidden` on `main` | It would make the layout test pass wrongly |

6. **Four area files:**
   - `docs/agents/content.md`: Content, except the `tsconfig.json` `types` and `scripts/*.ts` syntax bullet, which goes to Layout in `AGENTS.md`.
   - `docs/agents/progress-and-marking.md`: Progress, Marking and time.
   - `docs/agents/study.md`: Flashcards and scheduling, Grammar, except the Settings "Back to home" bullet.
   - `docs/agents/ui.md`: Dashboard, Styling, Accessibility and hosting, and the Settings "Back to home" bullet.
7. **`AGENTS.md` keeps** the intro, Verify gate, Layout, SvelteKit 3 names, Pins, Sandbox limits, a pointer table, and the rules below. Each lives in `AGENTS.md` only.
   - Rules that bite from outside their area:
     - never reuse a shipped content id;
     - app code reads content only through `virtual:content`, imports types from `schema.ts`, and never imports `load.ts` or reads files;
     - the progress store opens only from `onMount`, and so does `createScheduler()`;
     - a stored record shape change bumps both version numbers, and `schedule` holds JSON values only;
     - library code takes a `Clock` or `now`, never the wall clock, and days are not `24 * 3600 * 1000`;
     - no site nav or skip link; pages add no `<main>`; every page sets its `<title>`; a new route needs a row in `e2e/pages.ts`.
   - Writing e2e tests:
     - drive time with `page.clock`;
     - use up the allowance with `useUpAllowance`;
     - a finished screen has two "Back to home" links, so find the bottom one relative to the screen;
     - assert a loaded state before any zero or absence check;
     - wait for focus before each key press;
     - set up state first for controls that render only in some state.
8. **"A released level has no unreviewed content" goes to `content.md`**, not `AGENTS.md`: validation reports it, so it does not bite silently.
9. **Pointers are a table**, "Before planning or changing X, read Y", with backticked full paths and never `@` imports, which would load the file every session (unverified assumption about Claude Code). Every directory under `src/lib`, `src/routes`, `e2e`, `scripts` and `content` has a row or is covered by `AGENTS.md`. The `ui.md` row names `src/routes/+page.svelte`, where the home link-name pins apply.
10. **The check covers `AGENTS.md` and every `docs/agents/*.md`**, and fails on an area file `AGENTS.md` does not name by backticked full path. `docs/` stays out of the sources, so the new files cannot vouch for names. `src/lib/agents-doc.ts` is a source, so its comments must not hold example names.
11. **Allowlist entries no doc uses any more are removed** by hand. No test for it.
12. **`docs/agents/` stays ignored by Prettier**, as all of `docs/` is.
13. **Move whole bullets first, then lift rules out, then prune**, so each diff shows one kind of change.
14. **No app behaviour or version change.**

## Cycles (one commit each, suite green at every commit)

Every cycle ends with `npm run verify`.

1. **Check covers area files.** Red: unit test for `unreferencedDocs(agentsText, docPaths)` in `agents-doc.test.ts`: a backticked full path counts; a bare name or a plain Markdown link does not. Green: implement it in `agents-doc.ts`. The path and name tests run over `AGENTS.md` plus `docs/agents/*.md` taken from the existing git file list (the directory does not exist yet, so no `readdirSync`), filtered by `existsSync`, and report the file with each failure. The test that no area file is unreferenced is a guard. Rename the `describe` block and fix comments that say only `AGENTS.md`. Files: `agents-doc.ts`, `agents-doc.test.ts`.
2. **Move.** Guard. Move whole bullets verbatim per decision 6; add the pointer table; fix the Verify gate sentence ("this file"); fix references that now cross files (grep for section names first); `README.md:66` says the content rules are in `docs/agents/content.md` and the rules that apply everywhere are in `AGENTS.md`, linking both. By hand, not committed: every non-blank line of the old `AGENTS.md` appears exactly once across the new files apart from listed edited lines; a made-up name in an area file fails; an unnamed extra file fails; pointer coverage per decision 9. Files: `AGENTS.md`, `docs/agents/*.md`, `README.md`.
3. **Lift rules.** Docs only. Split the mixed bullets and move the decision 7 rules into `AGENTS.md`, each ending in one place. Files: `AGENTS.md`, `docs/agents/*.md`.
4. **Prune `AGENTS.md`.** Docs only.
5. **Prune `content.md`.** Docs only.
6. **Prune `progress-and-marking.md`.** Docs only.
7. **Prune `study.md`.** Docs only.
8. **Prune `ui.md`.** Docs only, plus `src/lib/agents-doc.ts` if `isMobile` or `rgb` is no longer used.
9. **Close.** Delete todo item 4 (items 5 and 7 keep their numbers). Record `wc -c` before and after for each file under Sizes, with the `AGENTS.md` total on its own since it is the per-session cost. Files: `docs/todo.md`, this plan.

Cycles 4 to 8 each add their rows to Cuts in the same commit. A cycle that finds nothing to cut is dropped and noted under Deviations. A doc statement found wrong is corrected; code found wrong becomes a todo item, not a change here.

## Tests touched by user-visible text

None: no app output changes. `src/readme.test.ts` pins that README links exist and that `AGENTS.md` stays linked.

## Cuts

| File | What was cut | Where the reader sees it now |
|---|---|---|
| `AGENTS.md` | Verify gate step list and the format command | `verify` and `format` scripts in `package.json`; `playwright.config.ts` for how the build is served |
| `AGENTS.md` | Layout: where unit and e2e tests live, their environment and browser | `vite.config.ts` `test` block, `playwright.config.ts` |
| `AGENTS.md` | Layout: SPA, `ssr = false`, `200.html` fallback | `src/routes/+layout.ts`, `playwright.config.ts`, `docs/deploy.md`, intro line |
| `AGENTS.md` | `@types/node`, the `types` value, erasable syntax for scripts | `tsconfig.json` (`types`, `erasableSyntaxOnly`, which fails `npm run check`) |
| `AGENTS.md` | `src/content.d.ts` typing note | the `virtual:content` declaration in that file |
| `AGENTS.md` | `systemClock` / `fixedClock` usage | `src/lib/time/clock.ts` |
| `AGENTS.md` | Node version and `ts-fsrs` version numbers | `package.json`, `mise.toml` |
| `content.md` | File naming, level directory and `order` optionality | `validate.ts` and `lint.ts` messages |
| `content.md` | Strict objects, lint rule list, `loadContentDir` option | `schema.ts` (`strictObject`), `lint.ts`, `load.ts` |
| `content.md` | One gap per sentence, id pattern and uniqueness | `schema.ts` and `validate.ts` messages |
| `content.md` | Comparison normalisation for distractors and glosses | `schema.ts` |
| `content.md` | Order mechanics: unlisted, missing, duplicate, stable sort, unreadable levels file | `validate.ts` (`orderErrors`, `sortedByOrder`), `lint.ts` doc comment |
| `content.md` | `alternatives` format and rejection rules | `WordSchema` messages in `schema.ts` |
| `content.md` | Paragraph split regex and 300-character limit | `grammar/explanation.ts`, `lint.ts` message |
| `content.md` | `noun` shape, whole-word rule, exempt ids | `NounSchema` and `nounRule` in `schema.ts`, `seed.test.ts` |
| `content.md` | `virtual:content` typing note, `CONTENT_DIR`, content npm scripts, Prettier reminder | `vite.config.ts`, `package.json`, `npm run lint` message |
| `progress-and-marking.md` | Where progress lives, how pages open it, `countSkippedRecords` behaviour | `store.ts` doc comments, `idb-store.ts`, `study-session.svelte.ts` |
| `progress-and-marking.md` | Allowance shape and malformed-value handling | `allowance.ts` (`parseAllowance`) |
| `progress-and-marking.md` | `mark` outcomes, rule ids, ordering and examples, empty `accepted` | `mark.ts`, `mark.test.ts` |
| `progress-and-marking.md` | `markChoice` semantics | comment in `mark.ts` |
| `progress-and-marking.md` | Wrong-answer message, diff algorithm, `prettier-ignore` reason | `WrongTyped.svelte` (markup and comment), `diff.ts`, `diff.test.ts` |
| `progress-and-marking.md` | Day function descriptions | comments in `day.ts` |
| `study.md` | Scheduler wrapper, casts, stored schedule format and unreadable counting | comments in `scheduler.ts` and `schedule.ts` |
| `study.md` | Queue order, daily limits, suspended cards, repeat window | comments in the `queue.ts` files, `session.ts`, `cards.ts` |
| `study.md` | "More" buttons, button focus, one-point page without cap | `SessionDone.svelte`, `GrammarPractice.svelte`, `allowance.ts` |
| `study.md` | Back-to-home layouts, progress line, details markup, typed mode, gender drill | the two `+layout.svelte` files, the study page, `typed.ts` |
| `study.md` | Route lists, shared-module list, `SessionDone` links | the route tree and imports; e2e rule in `AGENTS.md` |
| `study.md` | Point scheduling, choice rotation, marking, explanation test id, gender note, `queueFor` | `options.ts`, `gap.ts`, `gender-note.ts`, `GrammarPractice.svelte` |
| `ui.md` | Dashboard logic, streak stepping, progress and count definitions, unreadable note, level marker | comments in `streak.ts`, `progress.ts`, `due.ts`; `+page.svelte` |
| `ui.md` | Colour tokens, column, breakpoint, hook class list, `:focus-visible` | `src/app.css` |
| `ui.md` | What the layout and a11y specs assert, `isMobile` mention, `pages.ts` | test names in `layout.spec.ts`, `a11y.spec.ts`; `AGENTS.md` rule |
| `ui.md` | Focus order per screen, `trailingSlash`, Settings link placement | `keyboard.spec.ts`, `deep-link.spec.ts`, `+layout.ts`, `focus.ts` |

| `study.md` | Gender drill and wrong-answer branches (added locations) | comment in `flashcards/gender.ts`, `marking/Feedback.svelte`, `flashcards/cards.ts` |

## Sizes

Bytes by `wc -c`. Only `AGENTS.md` is loaded every session.

| File | Before | After |
|---|---|---|
| `AGENTS.md` | 28494 | 5831 |
| `docs/agents/content.md` | – | 1665 |
| `docs/agents/progress-and-marking.md` | – | 1635 |
| `docs/agents/study.md` | – | 1419 |
| `docs/agents/ui.md` | – | 2767 |
| Total | 28494 | 13317 |

## Deviations

- Cycle 7: the first commit held a bare `+layout.ts` that failed the path check. It was fixed and the commit amended (`5595c9d`) before any later commit.
- After cycle 9, the audit found cuts that decisions 2 and 5 should have kept (bare `plural`, hex colour tokens, reviewed e2e fixtures, the link and layout pins) and wrong statements (the README pointer, the `bareForm` reason, four over-strong claims). A follow-up commit restores and fixes them, and adds todo item 9 for the unchecked review log. Cuts rows that name an e2e spec are superseded by the restored pins.
