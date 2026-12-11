# Plan 5: Shared marking and time (module 4 of plan 1)

Implements module 4 of `docs/plans/1-german-review-site.md`: pure functions to mark a typed or chosen answer (`src/lib/marking`) and an injectable clock with a local-midnight day boundary (`src/lib/time`). One small wiring change moves the existing `/settings` page onto the clock. No scheduling, queues, streaks or study UI.

## Problem

Plan 1, module 4 asks for marking and time as pure functions (`docs/plans/1-german-review-site.md:84-87`), under Decision 11 (case-sensitive; outcomes `correct`, `accepted-with-note`, `wrong`; `ae/oe/ue` for `ä/ö/ü` and `ss` for `ß` as separate rules; typos are `wrong`) and Decision 15 (local midnight, one injectable clock used by the scheduler, queue limits and streaks). Modules 5, 6 and 7 consume both, so the API must cover what they need without UI copy.

Step 1 findings:

- There is no `src/lib/marking` or `src/lib/time`. `src/lib` holds `levels.ts`, `content/` and `progress/`.
- Grammar items carry the data marking needs: `accepted: string[]` (min 1, `src/lib/content/schema.ts:40`, in `itemFields`) on both item types, and `distractors` on choice items (`schema.ts:50`). The validator only rejects a distractor that exactly equals an accepted answer (`schema.ts:52`), so `Masse` can be a distractor for `Maße`. That is why choice marking must not use the lenient typed path (Decision 12).
- Two places read the wall clock directly: `src/routes/settings/+page.svelte:63` (`new Date()` for the export) and `:83` (`Date.now()` for the reminder). Plan 4 deliberately left the library clock-free (`exportReminderDue` takes `now`).
- `tsconfig` lib includes `ESNext` and `DOM`, so `Intl.DateTimeFormat` types compile. Vitest runs in the `node` environment (`vite.config.ts`).
- Existing e2e tests pin the settings text and test ids (`e2e/settings.spec.ts`): "Level saved", "Progress imported", `export-reminder`, `persistence-status`. This plan changes no visible text.

Verified by running in this session (Node 26, scratch, not committed):

- `Intl.DateTimeFormat` with `timeZone` reports the local calendar date: `2026-03-29T22:30Z` is 2026-03-30 in `Europe/Berlin` and `Pacific/Auckland`, 2026-03-29 in `UTC`. The runtime zone is `Intl.DateTimeFormat().resolvedOptions().timeZone`. (This was run with `en-CA` `format()`; the plan does not rely on that, see Decision 8.)
- `'Ä'.normalize('NFD').length` is 2, so NFC normalisation matters.

Unverified assumptions (each resolved by running, in the cycle named):

- That `formatToParts` with `en-US` and `numberingSystem: 'latn'` yields Latin `year`, `month`, `day` parts in Node and Chromium: cycle 12 (browser behaviour is exercised by the cycle 17 e2e run).
- That Berlin's DST days are 23 h (2026-03-29) and 25 h (2026-10-25): cycle 15 asserts it from the real tz database (cycle 14 works on keys and cannot see DST). The same applies to the `Antarctica/Troll` 26 h day on 2026-10-25 and the `America/Santiago` midnight skip on 2026-09-06: a wrong date fails there and is corrected, not assumed.
- That Playwright's `page.clock` (install, fast-forward) survives a reload and reaches the page's `Date.now()` and `new Date()`: cycle 16. Under a fake clock, the `setTimeout(..., 0)` blob revoke in `+page.svelte:72` may not fire until time moves; the test must not assert on it.

## Decisions

1. **Result shape (user-approved):** `mark(answer, accepted): MarkResult` where `MarkResult = { outcome: 'correct' | 'accepted-with-note' | 'wrong'; rules: MarkingRule[]; expected: string }`. `rules` refines the approved `note?` into an array because one answer can need several rules; it is empty unless the outcome is `accepted-with-note`. `MarkingRule` is `'ae-for-ä' | 'oe-for-ö' | 'ue-for-ü' | 'ss-for-ß'`. `rules` holds each rule used once, in that fixed order (not in order of occurrence). `expected` is the matched variant, NFC-normalised, or the normalised `accepted[0]` when wrong. UI wording stays in modules 5 and 6.
2. **Leniency (user-approved): trim and NFC only.** The answer is trimmed at both ends and NFC-normalised; accepted variants are NFC-normalised too, so a decomposed variant in content still matches. Inner spacing, case and punctuation stay exact. Typos are `wrong` (plan 1 Decision 11).
3. **Exact first, across all variants.** The matcher makes two passes: if the answer equals any variant, the outcome is `correct`; only then are rules tried. With variants `['Mädchen', 'Maedchen']`, the answer `Maedchen` is `correct`, not a note via the first variant.
4. **Digraph rules apply to the accepted variant, per occurrence.** A linear left-to-right matcher walks the normalised variant. At `ä` the answer may have `ä` or `ae`; at `Ä`, `Ä` or `Ae`; likewise `ö/oe`, `ü/ue`, `ß/ss` and capitals. Every other character must match exactly. Each rule is decided at its own occurrence, so `fuer Brüder` for `für Brüder` is accepted with `['ue-for-ü']`. The alternatives never share a first letter (`ä` vs `a`, `ß` vs `s`), so there is one possible alignment and no backtracking. The first variant in list order that matches wins. Rules never apply to the answer: a learner typing `Mädchen` against a variant `Maedchen` is `wrong`. Capital `ẞ` is not handled (rare; recorded so it is not re-raised).
5. **Articles and punctuation are the caller's.** Whether `das Essen` or `Essen` is wanted is a content question for module 5, which passes the full strings. Marking never strips articles or punctuation.
6. **Empty `accepted` throws.** Validation guarantees at least one variant (`schema.ts`), so an empty list is a programming error, not a `wrong` answer.
7. **Clock (user-approved scope):** `Clock = { now(): number }` (epoch ms, as in plan 4). `systemClock` reads `Date.now()`; `fixedClock(at)` is for tests. Library code takes a `Clock` or a plain `now` and never reads the wall clock itself.
8. **Day boundary: local midnight, explicit zone.** `dayKey(at, timeZone = runtime zone)` returns the local `YYYY-MM-DD`, built from `formatToParts` (`year`, `month`, `day` parts, `en-US` with `numberingSystem: 'latn'`), not from the ordering of `format()` output, which depends on browser locale data. One formatter is cached per zone, since `startOfNextDay` calls `dayKey` about 28 times. `nextDayKey(key)` and `daysBetween(from, to)` (signed, whole days) work on keys with UTC arithmetic, so they are DST-free. `startOfNextDay(at, timeZone?)` returns the first instant whose `dayKey` differs from `dayKey(at)`, found by binary search over `[at, at + 48 h]`; 48 h is far above the longest real day (26 h), so there is no not-found branch. The premise is that `dayKey` never decreases as time increases, which holds for current zones. It is correct on 23 h, 25 h, 22 h and 26 h days and for zones with no midnight. Callers must not assume `nextDayKey(dayKey(at))` equals `dayKey(startOfNextDay(at))`: a zone that skips a whole calendar day (`Pacific/Apia`, 2011) breaks that. No `startOfDay`, no Svelte store: nothing consumes them yet.
9. **Wiring (user-approved):** `/settings` uses `systemClock` instead of `Date.now()` and `new Date()`. Behaviour is unchanged, so it is done as a guard commit followed by a refactor commit.
10. **No new dependencies.** `Intl` is built in.
11. **Files:** `src/lib/marking/mark.ts` (+ test), `src/lib/time/clock.ts`, `src/lib/time/day.ts` (+ tests). Imports use `#lib/...ts`.
12. **Choice marking is exact (review finding 1, accepted).** `markChoice(chosen, accepted): { outcome: 'correct' | 'wrong'; expected: string }` uses exact membership after NFC normalisation, with no trimming and no rules. Module 6 uses it for choice items and `mark` for typed gaps; `mark` is never called for a chosen option.
13. **Review verdicts.** Findings 1 to 11 accepted and folded in. Finding 12 (an ESLint `no-restricted-properties` rule for `Date.now()` and argument-less `new Date()` in `src/lib`, plus raising the UTC-date export filename) is rejected: it adds tooling nobody asked for, the rule stays documented in `AGENTS.md`, and the filename is a separate behaviour question outside this plan.

## Cycles (one commit each, suite green at every commit)

Run `npm run format`, then `npm run lint && npm run check && npm test` before every commit. Cycles 16 and 17 run `npm run verify`. Tests are tables where the cases share a shape.

1. **An exact answer is correct.**
   - Failing test (`mark.test.ts`): `mark('Essen', ['Essen'])` and, with two variants, `mark('Speise', ['Essen', 'Speise'])` are `{ outcome: 'correct', rules: [], expected }` with `expected` the matched variant.
   - Change: `mark` returns `correct` when the answer equals a variant; `MarkResult` and `MarkingRule` types.
   - Files: `src/lib/marking/mark.ts`, `mark.test.ts`.

2. **Anything else is wrong, and case matters.**
   - Failing test: `mark('essen', ['Essen'])` and `mark('Trinken', ['Essen', 'Speise'])` are `wrong` with `expected` the first variant; an empty accepted list throws.
   - Change: wrong branch, empty-list guard.
   - Files: `mark.ts`, `mark.test.ts`.

3. **Trim and NFC, both directions.**
   - Failing test: `' Essen\n'` is correct; a decomposed answer against a composed variant is correct, and a composed answer against a decomposed variant is correct; a wrong answer's `expected` is the NFC form of `accepted[0]`.
   - Change: normalise answer and variants (trim the answer, NFC both) before comparing.
   - Files: `mark.ts`, `mark.test.ts`.

4. **`ae` for `ä`, and exact beats a rule.**
   - Failing test: `mark('Maedchen', ['Mädchen'])` is `{ outcome: 'accepted-with-note', rules: ['ae-for-ä'], expected: 'Mädchen' }`; `Madchen` stays `wrong`; with variants `['Mädchen', 'Maedchen']` the answer `Maedchen` is `correct` with `expected: 'Maedchen'` (red against a single-pass loop).
   - Change: exact pass over all variants first, then the linear per-occurrence matcher with the `ae` entry (Decision 4).
   - Files: `mark.ts`, `mark.test.ts`.

5. **`oe` for `ö`.**
   - Failing test: `mark('schoen', ['schön'])` gives `rules: ['oe-for-ö']`.
   - Change: add the `oe` entry.
   - Files: `mark.ts`, `mark.test.ts`.

6. **`ue` for `ü`.**
   - Failing test: `mark('fuer', ['für'])` gives `rules: ['ue-for-ü']`.
   - Change: add the `ue` entry.
   - Files: `mark.ts`, `mark.test.ts`.

7. **`ss` for `ß`.**
   - Failing test: `mark('Strasse', ['Straße'])` gives `rules: ['ss-for-ß']`.
   - Change: add the `ss` entry.
   - Files: `mark.ts`, `mark.test.ts`.

8. **Capital umlauts.**
   - Failing test: `mark('Aepfel', ['Äpfel'])` gives `ae-for-ä`; `Oel` for `Öl` gives `oe-for-ö`; `Uebung` for `Übung` gives `ue-for-ü`; lower-case `aepfel` for `Äpfel` stays `wrong`.
   - Change: each rule also maps its capital form (`Ä` to `Ae`).
   - Files: `mark.ts`, `mark.test.ts`.

9. **Several rules and several occurrences (guard).**
   - Guard tests (the cycle 4 matcher already covers them; if any fails, fix `mark.ts` in this commit): `Gruesse` for `Grüße` gives `['ue-for-ü', 'ss-for-ß']`; `Grüsse` gives `['ss-for-ß']`; `fuer Brüder` and `fuer Brueder` for `für Brüder` give `['ue-for-ü']` once; `Fussgaenger` for `Fußgänger` gives `['ae-for-ä', 'ss-for-ß']` (fixed order, although `ß` occurs first); the learner's `Mädchen` against a variant `Maedchen` is `wrong`; `Madchen` is `wrong`.
   - Files: `mark.test.ts` (and `mark.ts` only if needed).

10. **Choice marking is exact.**
    - Failing test: `markChoice('Maße', ['Maße'])` is `{ outcome: 'correct', expected: 'Maße' }`; `markChoice('Masse', ['Maße'])` is `wrong` with `expected: 'Maße'` (no rule applies); `markChoice('maße', ['Maße'])` is `wrong`; an empty accepted list throws.
    - Change: `markChoice` in `mark.ts`.
    - Files: `mark.ts`, `mark.test.ts`.

11. **A clock.**
    - Failing test (`clock.test.ts`): `fixedClock(5).now()` is 5; with `vi.useFakeTimers()` and `vi.setSystemTime(1000)`, `systemClock.now()` is 1000; `afterEach` calls `vi.useRealTimers()`.
    - Change: `Clock`, `systemClock`, `fixedClock`.
    - Files: `src/lib/time/clock.ts`, `clock.test.ts`.

12. **The local day key.**
    - Failing test (`day.test.ts`, table over zones): `2026-03-29T22:30:00Z` is `2026-03-30` in `Europe/Berlin` and `Pacific/Auckland`, `2026-03-29` in `UTC`; in Berlin `2026-03-29T21:59:59.999Z` is `2026-03-29` and `22:00:00.000Z` is `2026-03-30`. A no-zone case checks the key equals the one for the runtime zone (vacuous when the runner is UTC; accepted).
    - Change: `dayKey(at, timeZone?)` from `formatToParts` parts with a per-zone formatter cache (resolves the `formatToParts` assumption in Node).
    - Files: `src/lib/time/day.ts`, `day.test.ts`.

13. **The next day key.**
    - Failing test: `nextDayKey('2026-01-31')` is `2026-02-01`; `2026-12-31` gives `2027-01-01`; `2028-02-28` gives `2028-02-29` and `2028-02-29` gives `2028-03-01`; `2026-02-28` gives `2026-03-01`.
    - Change: `nextDayKey` with UTC date arithmetic.
    - Files: `day.ts`, `day.test.ts`.

14. **Days between keys.**
    - Failing test: `daysBetween('2026-03-28', '2026-03-30')` is 2 across the Berlin DST change; the reverse is -2; the same key is 0; `2026-12-31` to `2027-01-01` is 1.
    - Change: `daysBetween` via `Date.UTC`.
    - Files: `day.ts`, `day.test.ts`.

15. **The start of the next day.**
    - Failing test: in Berlin, `startOfNextDay(2026-03-29T10:00Z)` is `2026-03-29T22:00Z` (a 23 h day) and `startOfNextDay(2026-10-25T10:00Z)` is `2026-10-25T23:00Z` (a 25 h day); an ordinary day gives 24 h; an instant exactly on a boundary returns the following boundary; for every case `dayKey(result)` differs from `dayKey(at)` and `dayKey(result - 1)` equals it. Two zone cases assert by property, not by hard-coded instants, because their dates come from the tz database: `Antarctica/Troll` on 2026-10-25 (a 26 h day, so from its first instant the answer is exactly `at + 26 h`) and `America/Santiago` on 2026-09-05 (the next local day starts at 01:00 because 00:00 is skipped).
    - Change: `startOfNextDay` by binary search over `[at, at + 48 h]` (resolves the DST-length assumption). No throw branch: no real zone has a day near 48 h, and an untestable branch is not added.
    - Files: `day.ts`, `day.test.ts`.

16. **Settings reminder across 14 days (guard).**
    - Guard test (`e2e/settings.spec.ts`, new): with `page.clock` installed at a fixed time, import a valid export, export it and confirm the reminder is gone; fast-forward 15 days, reload, and the reminder returns. It passes before the refactor in cycle 17 and must still pass after; run it alone first and record that it passed. It does not assert on the blob revoke. If `page.clock` cannot carry fake time across a reload, record a deviation and fall back to the 14-day boundary tests already in `reminder.test.ts`.
    - Change: none to production code. Run `npm run verify`.
    - Files: `e2e/settings.spec.ts`.

17. **Settings page uses the clock (refactor).**
    - No new test; cycle 16 pins the behaviour.
    - Change: `src/routes/settings/+page.svelte` reads `systemClock.now()` instead of `Date.now()` and `new Date()`. Run `npm run verify`; rerun the settings e2e tests 10 times.
    - Files: `src/routes/settings/+page.svelte`.

18. **Docs.**
    - No test. `AGENTS.md` gains a Marking and time section: marking is case-sensitive, trims and NFC-normalises, applies digraph rules per occurrence to accepted variants only, returns rule ids not text, and `markChoice` (exact) is for chosen options; library code takes a `Clock` or `now` and never calls `Date.now()`; days are local `YYYY-MM-DD` keys with an explicit zone parameter in tests; `nextDayKey(dayKey(at))` is not guaranteed to equal `dayKey(startOfNextDay(at))`; capital `ẞ` is unhandled.
    - Gate: `npm run verify` exits 0.
    - Files: `AGENTS.md`.

## Tests touched by user-visible text

- None change. `e2e/settings.spec.ts` pins "Level saved", "Progress imported", `export-reminder` and `persistence-status`; cycle 16 adds a test and edits no existing assertion. `e2e/home.spec.ts` is untouched.

## Deviations

- Cycle 2 (`587a93d`): the implementation was written before the cycle's tests. I stashed it, added the tests, saw them fail, then restored it. Red was observed, but the order was wrong.
- Cycle 15 (`6ba4f8f`): the `startOfNextDay` table cases were first written with `...Z` expected strings, but `toISOString` returns `.000Z`. The implementation was right and the test data was wrong. I fixed the data in the same commit.
- Cycle 16 (`31b8818`): resolved the `page.clock` assumption. The clock survives `reload()`, so the plan's fallback was not needed. The guard passed on first run, as a guard should.
- Cycle 15 (`6ba4f8f`): the Troll and Santiago date facts held as properties (the next-day instant is the first instant with a different `dayKey`), so no hard-coded instants and no exact `at + 26 h` assertion were needed.
- Cycles 4, 8, 9 and 10 (`92e7306`, `e977677`, `06f65f4`, `e169bd8`): the `Madchen`, `aepfel` and `markChoice` `Maße`/`Masse`/`maße` cases were first left out or replaced with analogous ones (der/das/die, `Mädchen`). The commit-auditor caught this. They were added afterwards as guards in `4469943`.
- Cycles 12 and 14 (`089b2b0`, `4576c42`): the `dayKey` boundary used `21:59:59Z` instead of `21:59:59.999Z`, fixed in `8bfa295`. The `daysBetween` data differs from the plan's (03-29 to 03-30, and 12-25 to 01-05). It still covers the DST change and the year end, so it was kept.
- Cycle 18 (`888e9c4`): the `AGENTS.md` section first left out `ẞ`, the explicit time zone in tests, "Clock or plain `now`", and the per-occurrence and rule-id wording. Added in the follow-up commit.
