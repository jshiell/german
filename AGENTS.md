# German review site

Text-only German review site (A1–B2): flashcards and grammar gap exercises. Roadmap: `docs/plans/1-german-review-site.md`. SvelteKit 3 SPA, local-first, no server in v1.

## Verify gate

`npm run verify` is the only gate (no hosted CI). It runs, in order, and stops at the first failure:

1. `npm run lint` — ESLint and Prettier check
2. `npm run check` — `svelte-kit sync` then `svelte-check`
3. `npm test` — Vitest unit tests
4. `npm run validate-content` — validates `content/` and `e2e/content/`
5. `npm run test:e2e` — builds once with `CONTENT_DIR=e2e/content`, then Playwright against the built `build/` served by `sirv-cli` with `200.html` as the single-page fallback

`npm run format` rewrites formatting.

## Layout

- Unit tests: colocated `src/**/*.test.ts`, Vitest, `node` environment. Config is the `test` block in `vite.config.ts`.
- End-to-end tests: `e2e/*.spec.ts`, Playwright, Chromium only.
- Shared code lives in `src/lib` and is imported as `#lib/<file>.ts` (extension required). `src/lib/levels.ts` owns the CEFR level list; import it, never redefine it.
- The app is an SPA (`ssr = false` in `src/routes/+layout.ts`). The host must serve `200.html` for unknown paths.

## Content

- Files: `content/levels.json` (`{ "released": [...], "order": {...} }`, required; `order` is optional), `content/<level>/words/<topic>.json`, `content/<level>/grammar/<point-id>.json`. `<level>` is lowercase (`a1`) and must match the file's `level`; the filename must equal the topic or point id.
- Schema and rules live in `src/lib/content/schema.ts` and `validate.ts`. Every object is strict: unknown keys are errors.
- A gap sentence has exactly one `___`. Ids match `^[a-z0-9]+(-[a-z0-9]+)*$` and are unique across words, points and items. Never reuse an id once it has shipped: the validator cannot see history, so this is a process rule.
- Two more checks in `schema.ts`. Distractors of a choice item may not repeat (compared trimmed and NFC-normalised), because equal options crash the keyed each. Glosses are unique within a deck (compared trimmed and case-insensitively), because an en-de card shows the gloss and accepts one lemma; different decks may share a gloss.
- Order: `order.<LEVEL>.decks` (topics) and `order.<LEVEL>.points` (ids) in `levels.json` set the order within a level, which decides the home study link, the new-card and new-point order, and the lists. Unlisted decks and points follow in path order. A listed name with no input file, or listed twice, is an error at `order.<LEVEL>.<decks|points>.<i>`. `validateContent` applies it as a stable sort after the duplicate-id check. `seed.test.ts` requires every A1 deck and point in `content/` to be listed, so list each new file in the commit that adds it.
- A word may have `alternatives`: other answers a typed en-de card accepts. For a word with an `article` each alternative carries its own article (`das Team` for `die Mannschaft`, case-sensitive prefix); a word without one writes them bare and may not use an article prefix. The validator rejects an empty alternative, one equal (article removed) to the lemma or another alternative, and one equal to another word's lemma in the same deck. Content only, so no version bump. `bareForm` lives in `src/lib/content/bare-form.ts` so the app need not import zod.
- A grammar `explanation` is split into paragraphs at blank lines (`\n\n`, `explanationParagraphs` in `grammar/explanation.ts`, shown by `Explanation.svelte`). Splitting is a whitespace-only edit. No paragraph may exceed 300 characters; `seed.test.ts` checks this for every level, so `npm test` enforces it and `validate-content` does not.
- A grammar item may have `noun: { word, gender }` (`gender`: `masculine`, `feminine`, `neuter` or `plural`), written after `accepted` / `distractors` and before `reviewed`. `word` must be a whole word of the sentence (split on `\p{L}+`, so `Kind` does not match `Kindern`). Content only: no export or IndexedDB change. `seed.test.ts` requires `noun` on every item whose `accepted` answer is a determiner (articles, ein-/kein-, possessives, `zur`/`ins`-style contractions), per level with the count pinned, except the exempt ids `time-prepositions-im`, `time-prepositions-am`, `possessives-seine` and `possessives-ihr` (the usual error there is not gender). `npm test` enforces it; `validate-content` does not. A new determiner item needs `noun` and a bumped count.
- Every word, point and item has `reviewed`. A level listed in `released` may contain no unreviewed content (validation fails). Dev (`serve`) shows unreviewed content; `build` drops it. The dev plugin watches each `.json` file that existed when the server started (watching the directory breaks `npm run dev` on Vite 8), so restart the dev server after adding a content file.
- App code reads content only through `import content from 'virtual:content'` (typed by `src/content.d.ts`) and imports types from `schema.ts`; it never imports `load.ts` or reads files.
- `CONTENT_DIR` (default `content`) picks the directory the build uses. e2e builds use `e2e/content`, a fully reviewed fixture tree.
- `npm run validate-content` checks the trees; `npm run content-report` prints counts per level.
- Prettier checks JSON outside `docs/`: run `npm run format` after editing content.
- `@types/node` is installed and `tsconfig.json` sets `types` to `["$app/types", "node"]`; keep `$app/types` or Kit warns. `scripts/*.ts` run on Node directly, so use only erasable TypeScript syntax.

## Progress

- Progress lives in IndexedDB (`src/lib/progress/idb-store.ts`) behind the `ProgressStore` interface. The store opens only from `onMount` (via `#lib/progress/browser.ts`); never at module load.
- Tests: `idb` has no injectable factory, so store tests `import 'fake-indexeddb/auto'` and use a unique database name per test. The shared contract is `store.contract.ts`.
- Two version numbers, bumped separately: the export's `schemaVersion` (`CURRENT_SCHEMA_VERSION`, with a migration step per old version in `export.ts`) and the IndexedDB version passed to `openDB` (with an `upgrade` step). A change to the stored record shape (including the shape of `schedule`) is also an export change, so it bumps both: the IndexedDB version with an `upgrade` step that rewrites rows, and `schemaVersion` with a migration step. Bump only the IndexedDB version for a change the export does not see (for example a new index).
- `schedule` on a record holds JSON values only (`z.json()`): no `Date`, no functions. Store dates as ISO strings or numbers.
- The export file is the only backup path; there is no server. `lastExportAt` is device state: it is not exported and survives an import.
- The `settings` store also holds `allowance` (`{ day, cards, points }`, the extra new items asked for on that local day): device state like `lastExportAt`, so it is not exported, survives an import, and needs no version bump. A malformed value reads as none.
- Dev databases can go stale after a structure change: delete the `german-progress` database in the browser's devtools.

## Marking and time

- Typed answers go through `mark(answer, accepted)` in `src/lib/marking/mark.ts`. It trims, NFC-normalises, and is whitespace-sensitive inside the answer. It returns `correct` (exact match on any variant, checked first), `accepted-with-note` (the answer wrote `ä ö ü ß` out as `ae oe ue ss`, or differs from the variant only in letter case, with the `rules` used) or `wrong`. Rules apply only to the accepted variant, never to the learner's answer. Articles and punctuation are the caller's concern. Rules apply per occurrence, and `rules` holds rule ids (each once, in a fixed order), not text. A case-only difference is accepted with the `case` rule (last in the fixed order, shown as "different capitalisation"), for every word: a lower-case noun (`tisch`) is accepted with a note, not wrong, and `mark` does not know word class. It combines with the written-out rules: `STRASSE` for `Straße` is `ss-for-ß, case`, and capital `ẞ` reads as `ß` plus `case`. A capital umlaut is written out in title case (`Ae`), so `AEPFEL` for `ÄPFEL` also gets `case`. An earlier variant matched through `case` beats a later exact-case variant. A grammar gap where case carries meaning (`Sie`/`sie`) would accept the wrong word with a note. An empty `accepted` throws.
- Picking from fixed options goes through `markChoice(chosen, accepted)`: exact NFC membership, no trim, no rules.
- A wrong typed answer (flashcard typed mode, grammar typed gaps) reads `Wrong. You wrote <typed>. Expected <expected>` (`You wrote nothing` for an empty or whitespace-only answer), rendered by `src/lib/marking/WrongTyped.svelte`; the pages keep the submitted answer in their feedback state. `diffAnswer(answer, expected)` (`marking/diff.ts`) aligns the two by longest common subsequence over code points, case-insensitively, and returns `{ answer, expected }` as `{ text, wrong }` segments; unaligned characters are `wrong` on both sides (a missing letter is red in the expected word). The answer is normalised by `normaliseAnswer` (trim, NFC), shared with `mark`. Ties skip the answer's character first, so `Brott` for `Brot` marks the last `t`. `ae`/`oe`/`ue`/`ss` are not matched to `ä`/`ö`/`ü`/`ß`. The diff is against the displayed first form (`expected`), so for a noun with an article a miss such as `Tish` for `der Tisch` also marks `der ` as missing, and a near-miss of an alternative shows extra red. Choice gaps and the gender drill keep `Wrong. Expected X`. The markup in `WrongTyped.svelte` is under `prettier-ignore`: whitespace inside the spans would show in the text, and the exact-text e2e assertions pin it.
- Code that needs the time takes a `Clock` (`src/lib/time/clock.ts`) or a plain `now` number: `systemClock` in the app, `fixedClock(at)` in unit tests. Library code never reads the wall clock itself, and app code does not call `Date.now()` or `new Date()` for scheduling or reminders. In e2e, drive time with `page.clock`. Unit tests pass an explicit time zone to the day functions, so results do not depend on the machine.
- `src/lib/time/day.ts` owns day arithmetic. `dayKey(at, timeZone?)` is the local `YYYY-MM-DD`. `nextDayKey` and `daysBetween` are calendar arithmetic on those keys. `startOfNextDay(at, timeZone?)` is the next local midnight instant. Do not compute days as `24 * 3600 * 1000`: local days are 23 to 26 hours long. `nextDayKey(dayKey(at))` can differ from `dayKey(startOfNextDay(at))` when a zone skips a whole date (for example `Pacific/Apia`, 2011-12-30).

## Flashcards and scheduling

- Scheduling is `ts-fsrs` in FSRS-6 mode, wrapped in `src/lib/scheduling/scheduler.ts`. `createScheduler()` is async; create it in `onMount`, not at module load. `grade(scheduler, schedule | null, gradeName, now)` returns the next `Schedule`. The library's exported `Card` type is the legacy shape, so the wrapper casts at the `review` boundary; keep the casts there.
- A stored `schedule` is the JSON from `serialiseSchedule` (ISO strings for `dueAt` and `lastReviewAt`). `parseSchedule` revives the dates and returns `null` for anything it cannot read; a card with a `null` schedule or `state` 0 is new. The schema ignores unknown keys, so a library upgrade can add fields without a version bump.
- The queue (`src/lib/flashcards/queue.ts`) is due cards by due time, then new cards in deck order, up to `NEW_CARDS_PER_DAY` (10) minus the cards first reviewed today. "Today" is counted from `card:` log keys only. Suspended cards are skipped. Card order is every `de-en` card in deck order, then every `en-de` card.
- A session (`session.ts`) puts a graded card back at the end when it is due within 20 minutes, so a new card needs two Goods or one Easy to leave it. Repeats show immediately, with no timer.
- Asking for more: the empty and finished screens show "Study more (up to 10)" / "Practise more (up to 5)" (`CARDS_STEP`, `POINTS_STEP` in `scheduling/allowance.ts`) only when `moreAvailable` says a step would add something. Each press adds a step to today's allowance (`grantMore`), repeatable, and restarts the session; a grant from another day counts for nothing (`extraToday`). The queues and `studyCounts` take `extra`, so the home counts include it. The button takes focus on the finished screen only. The one-point grammar page has no cap and no button (`GrammarPractice` shows it only when given `moreStep`).
- e2e specs use up the allowance with `useUpAllowance` (`e2e/seed.ts`): fixed clock, `test.use({ timezoneId: 'UTC' })`, and an imported log of distinct `card:`/`point:` keys.
- `src/routes/flashcards/+layout.svelte` puts a "Back to home" link (a bare `<p><a>`, not a list item or nav) first on every flashcards page. It is the first Tab stop where nothing auto-focuses (the gender drill). `flashcards/+error.svelte` re-renders the root error page so the layout also wraps an unknown deck's 404: Kit picks the nearest `+error.svelte` strictly above the failing `[deck]/+layout.ts`, so without it the 404 has no link. Paths below a deck that match no route still get the plain root error page.
- `src/routes/grammar/+layout.svelte` and `grammar/+error.svelte` do the same for grammar: the link is first on every grammar page, and an unknown point's 404 is wrapped (Kit picks the nearest `+error.svelte` above `[point]/+layout.ts`). Paths below a point that match no route still get the plain root error page. On a choice gap, Tab after Next goes to the first option, not to the link: the focused Next button is removed and Chromium continues from where it was (`keyboard.spec.ts` pins it).
- The study screen shows `<p data-testid="progress">N cards left</p>` (`plural` from `#lib/plural.ts`): `session.queue.length`, the distinct cards still to leave the session, including the one on screen. A repeated card does not lower it. During typed feedback it keeps the pre-grade count. Due cards count; grammar practice has no such line.
- Once the answer is out, the study screen shows the word's details (`<div data-testid="details">`, from `cardDetails` in `flashcards/cards.ts`): the example (`example-de` with `lang="de"`, then `example-en`, muted) and, for a noun with a `plural`, `<p data-testid="plural" lang="de">Plural: die X</p>` (the stored plural is bare, the code adds `die`; the field is `pluralForm`, since `plural` is the page's helper). It shows after Reveal (after `#card-back`, before the grades) and after typed feedback (before Next), never before the answer, and it sits outside `#card-back` and the `role="status"` div: the grade buttons describe only `card-back`, and `flashcards.spec.ts` pins the status text. It holds no focusable element. The gender drill and grammar pages show no details.
- Typed mode is offered on `en-de` cards only. A noun accepts `der Tisch` or `Tisch`. A word with `alternatives` also accepts each one as written (and, for a word with an article, without it); the card back and feedback never show them. Grading is automatic: correct or accepted-with-note is Good, wrong is Again.
- Routes: `/flashcards` (decks for the stored level), `/flashcards/[deck]` (overview, suspended list), `/flashcards/[deck]/study`, `/flashcards/[deck]/gender`. The slug is `<level>-<topic>` from `deckSlug`, raw: Kit encodes and decodes it. An unknown slug is a 404; the `released` list is not consulted.
- The gender drill is unscheduled: it takes no store and writes no progress.
- Shared by flashcards and grammar: `scheduling/queue.ts` (`buildKeyedQueue`), `scheduling/review.ts` (`reviewItem`, which returns `{ dueAt, reps }`), the generic `Session<T>` in `flashcards/session.ts`, `marking/rule-text.ts` and `SessionDone.svelte`.
- `SessionDone.svelte` (finished and empty screens) ends with a `<p class="actions">` "Back to home" link after the "more" button; it takes no focus, the button keeps it. A finished screen therefore has two links with this name (layout, top; `SessionDone`, bottom), so tests find the bottom one relative to the screen (`getByTestId('reviewed')` then `xpath=following::a`), never by name alone or `.last()`.
- `src/routes/settings/+page.svelte` has its own "Back to home" link (`<p class="actions">`), first in the page before the h1 and its first Tab stop (nothing there auto-focuses). It is in the page, not a layout, because Settings is one route; `keyboard.spec.ts` pins the first position and the Tab stop.

## Grammar

- A point is scheduled as one unit, keyed `point:<id>` (no `direction`). Each review moves to the next item: the sentence shown is `items[reps % items.length]`, with `reps` from the stored schedule (`itemFor`). `reps` counts one per grade.
- Choice options are `[accepted[0], ...distractors]` rotated left by `reps % length` (`choiceOptions`): no randomness.
- Gaps are marked with `markGap` (typed through `mark`, choice through `markChoice`). Right is Good, wrong is Again (`gapGrade`); there is no self-grade.
- The queue (`grammar/queue.ts`) is due points, then new points in content order, up to `NEW_POINTS_PER_DAY` (5) minus the points first reviewed today (`point:` log keys only). A new point needs two Goods to leave a session.
- Routes: `/grammar` (points of the stored level), `/grammar/practice` (the level queue), `/grammar/[point]` (explanation), `/grammar/[point]/practice` (one point). An unknown point is a 404. A point with id `practice` would be shadowed by the static route; the validator does not forbid it.
- The explanation block carries `data-testid="explanation"` with one `<p>` per paragraph, on the point page and in practice feedback.
- After a wrong answer (typed or choice) on an item with `noun`, `GrammarPractice` shows `<p data-testid="gender-note">` (`genderNote` in `grammar/gender-note.ts`, e.g. `Bus is masculine (der Bus)`, `Eltern are plural (die Eltern)`) inside the `role="status"` div, after the `feedback` paragraph. The `feedback` text is unchanged; a correct answer shows no note.
- `GrammarPractice.svelte` takes a `queueFor` function, so the level queue and the one-point page share it.

## Dashboard

- The home page (`src/routes/+page.svelte`) shows the streak, progress and what to study. The pure logic is in `src/lib/stats/`: `streak.ts`, `progress.ts`, `due.ts`. The page reads the store only in `onMount` and renders the dashboard (`data-testid="dashboard"`) only once loaded. In e2e, assert a positive "loaded" state before any zero or absence check.
- The streak is global (all levels): consecutive local days with at least one `ReviewLogEntry`, counted back from today, or from yesterday if today has none yet. Days are stepped with `dayKey(startOfNextDay(...))`, not `nextDayKey`, so a zone that skips a date (`Pacific/Apia`) does not break it. Entries on a later local day than today are ignored. The gender drill writes no log, so it does not extend the streak.
- Days follow the device's current time zone, so travel can merge or split days. This is documented, not handled.
- Progress is for the stored level only. Cards total is two per word, points total is the level's points, and started means a readable schedule with `state !== 0` (suspended cards still count).
- Study counts equal the queue lengths (due plus the new items still allowed today). The flashcards count spans all the level's decks, but the "Study N cards" link goes to the first deck with a non-empty queue and carries that deck's own count. The grammar link goes to `/grammar/practice`.
- The home page adds no `<li>` (`home.spec.ts` asserts the level list). The list marks the stored level with `aria-current="true"` on its `<li>` (none when no level is stored; `storedLevel` is set in `onMount`) and adds no text. The link names "Study N cards" / "Practise N points" must not contain "Flashcards", "Grammar" or "Settings", which that spec finds by substring. The streak and the two progress lines sit in one `progress` panel with the links outside it (the study and practise links, or their "Nothing to ..." status). With no level the panel holds the streak alone, followed by a status sentence (not a second Settings link).

## Styling

- One global stylesheet, `src/app.css`, imported in `src/routes/+layout.svelte`. No framework, no web fonts or images. Colours, spacing and radius are CSS custom properties on `:root`; the `prefers-color-scheme: dark` block overrides the colour tokens, including `--error` (hex values, so `getComputedStyle` returns `rgb()`). There is no toggle and no stored preference.
- Mobile-first with one `min-width: 40rem` query. `main` is a centred column, `max-width: 40rem`, border-box. Never put `overflow-x: hidden` on `html`, `body` or `main`: it would hide the overflow `layout.spec.ts` looks for. The background is on `body`.
- Buttons, inputs, checkbox and radio labels and block-style links are at least 44px high; inputs and buttons use `font: inherit` (16px, so iOS does not zoom). The prompts (card front, gap sentence, gender lemma) are at least 24px. `:focus-visible` is a 2px solid outline with an offset.
- Hooks are a few classes: `actions` (a `<p>` whose link becomes a tile), `tiles` (a list of tile links), `levels` (the home level list, plain inline), `prompt`, `answer`, `muted`, `grades` (a wrapping group of buttons), `feedback` (the answer feedback paragraph, with an accent edge, `overflow-wrap: anywhere`), `typed` (the echoed answer, `white-space: pre-wrap`), `miss` (a wrong character: `--error` colour and a wavy underline, so it is not colour alone), `summary` and `progress` (panels: the finished session, and the home progress lines), `status` (a muted note with a left edge, for "Nothing to study", "Level saved", empty lists and the like; a class, not the `role="status"` live region, which is separate) and `explanation` (the grammar explanation block, a panel with generous line height) and `secondary` (an outlined button, used for Suspend and Unsuspend). A `<ul>` whose markers are removed gets `role="list"`, because WebKit drops list semantics from `list-style: none`. Styling adds no `<li>`, heading or link text, and keeps DOM order, except on home, where the progress panel now comes first and the Study and Practise links or their statuses follow it. `home.spec.ts` and `keyboard.spec.ts` still hold because nothing presses Tab on home and links are found by name or `following::`; the substring lookups in `home.spec.ts`, `keyboard.spec.ts` and the substring link lookups hold. The stored level in the home list is styled by the attribute rule `.levels [aria-current='true']` (`--text`, bold, underlined, so not colour alone), not a class.
- `e2e/layout.spec.ts` asserts the column at 1280px, no sideways scroll at 375, 768 and 1280px, tap-target heights at 375px, input and prompt text size, the outline, containment at 320px, and the dark and light backgrounds. Controls that render only in some state need that state set up first (a chosen level, the `e2e-sein` choice item, a suspended card, `useUpAllowance`). `e2e/pages.ts` is the shared page table for the layout and a11y specs.
- Narrow widths run in desktop Chromium, so they check layout width only: no `isMobile`, no touch, no real device. Behaviour on phones and tablets is unverified.

## Accessibility and hosting

- `src/routes/+layout.svelte` wraps every page in one `<main>`; pages do not add their own. There is no site nav and no skip link: `home.spec.ts` finds links by substring, so a nav would break it.
- Every page and `+error.svelte` sets `<title>` as `<Page> – German Review` (home is "German Review"). `e2e/a11y.spec.ts` pins each title and scans each page with axe (`@axe-core/playwright`, no rules disabled), plus the interactive states, in the light and the dark scheme. A new route needs a row in `e2e/pages.ts`.
- Focus: controls swap in place, so the focused one is removed. `focusOnMount` (`src/lib/focus.ts`) is a Svelte action that focuses the control that replaces it. Study: Reveal (the typed input instead in typed mode), then Good after Reveal, Next after typed feedback. Grammar: the typed input, then Next. Gender drill: Next. Settings: nothing, so its "Back to home" link is the first Tab stop. Choice gaps and the gender articles are not auto-focused. Reveal, Good, the typed inputs and the option and article groups carry `aria-describedby` to the content they skip (card front, card back, gap sentence, gender lemma). The Next buttons do not: the status region already announces their feedback.
- Feedback sits in an always-present `<div role="status">` outside the `{#if}`, so the change is announced. The DOM is pinned; that screen readers announce it is unverified.
- Keyboard specs (`e2e/keyboard.spec.ts`) `await expect(target).toBeFocused()` before each key press: saves are async and a key sent early lands on the body.
- `trailingSlash = 'never'` is set in `src/routes/+layout.ts` and pinned by `deep-link.spec.ts`.
- Hosting, caching and the PWA decision (none in v1) are in `docs/deploy.md`.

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
