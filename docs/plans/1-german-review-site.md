# Plan 1: German review site (A1–B2) — high-level roadmap

This is a roadmap. Each module below gets its own detailed plan (`docs/plans/<n>-<slug>.md`, TDD cycles inside), reviewed and approved before implementation. No module starts without its own plan. Each module is a sequence of green commits, one test and one implementation per commit.

## Problem

Build a text-only website for reviewing German by CEFR level, A1 to B2, inspired by Busuu and Duolingo. Two core modules:

1. **Flashcards**: word memorisation and spaced review.
2. **Grammar review**: sample sentences with a gap; the learner picks or types the correct completion.

Step 1 findings: the repo is empty (no commits, no `AGENTS.md`/`CLAUDE.md`, no `docs/plans/`, no code, no tests). This is plan 1; no house format exists beyond the `/plan-text` skeleton. Nothing to verify against source.

Claims checked by the plan reviewer from web sources (not from source code or a spike; module plans must re-verify):
- `ts-fsrs`: MIT, ESM/CJS/UMD. v6 needs Node 24 or later. API: `await DefaultScheduler()`, `newCard({now})`, `preview({card, now})`, `review({card, grade, now})` returning `{card, revlog}`.
- SvelteKit `adapter-static` prerenders everything only with `export const prerender = true` in the root layout, or with a `fallback` page (SPA mode). `ssr` must not be `false` when prerendering.
- Safari deletes script-writable storage, IndexedDB included, after 7 days of Safari use without interaction with the site. Home-screen web apps are exempt.

Still unverified assumptions: `idb`, `fake-indexeddb` under Vitest, axe via Playwright, current Node requirements of SvelteKit/Vite, the ts-fsrs `State` enum values and whether learning steps are configurable. (`npm view` is blocked in this sandbox.)

### Feature set

**Cross-cutting**
- Level selection (A1, A2, B1, B2). Content and progress are tagged by level; "study up to level X" is out of v1 (single level at a time).
- Streak and a simple progress view per level and module. No daily goal in v1.
- Responsive, keyboard-friendly, accessible (screen-reader labels, no colour-only feedback). Text only.
- English UI and glosses.
- Progress stored locally in the browser; export/import as JSON as the backup path, with persistent-storage request and export reminders.

**Flashcards**
- Decks per level and topic. Cards: German word or phrase, article and plural for nouns, English gloss, example sentence.
- Both directions: German→English (recognition) and English→German (production).
- Study modes: reveal-and-grade (Again/Hard/Good/Easy) and typed answer.
- Gender drill (der/die/das) over noun cards.
- FSRS scheduling; due queue with a new-cards-per-day limit; suspend a card.

**Grammar review**
- Grammar points grouped by level (e.g. A1 present tense, A2 Perfekt, B1 Konjunktiv II, B2 passive), each with an explanation page.
- Exercise types in v1: multiple-choice gap and typed gap. Instant feedback with a short rule explanation and accepted variants.
- The scheduler's unit is the grammar point; each review shows a different sentence from that point.

**Out of v1**: audio, images, accounts and sync, social features, leagues, user-created decks, native apps, word-order exercises (post-v1), daily goal, mixed multi-level study, content outside A1–B2.

## Decisions

1. **Stack: TypeScript, SvelteKit, Vite, Vitest, Playwright; runtimes via `mise`.** User-approved. One language, one deployable.
2. **Local-first v1; accounts later.** User-approved. Progress in IndexedDB.
3. **SQLite deferred to the later accounts/sync work.** With local-first there is no server data in v1; v1 builds with `adapter-static`.
4. **Static build mode is decided in module 1** (full prerender vs SPA fallback; `trailingSlash` set for the chosen host). Browser-only code (IndexedDB) is touched only behind a `browser` guard or `onMount`.
5. **Content: own curated content in the repo, LLM-drafted and human-reviewed.** User-approved. Goethe/CEFR lists are copyrighted: used as a topic guide only, never copied.
6. **Scheduling: FSRS via `ts-fsrs`** behind our own `Scheduler` interface, targeting the `review({card, grade, now})` API. User-approved.
7. **Node 24 or later**, pinned in `mise.toml`, because ts-fsrs v6 requires it (reviewer's reading of the README; re-verify in module 1).
8. **Grammar scheduling unit: the grammar point, rotating sentences.** User-approved. Right/wrong maps to FSRS Good/Again.
9. **Release scope: all of A1–B2 before v1.** User-approved (not A1–A2 only). The app ships only items with `reviewed: true`, filtered at build time. Seed and in-progress content may be unreviewed without breaking CI. CI and `verify` never gate on content volume; a non-gating report lists counts per level. Levels are marked `released` explicitly when their content is complete, and the v1 release needs all four.
10. **Scope changes (user-approved):** add English→German direction and the gender drill; defer word-order exercises past v1; streak only, no daily goal.
11. **Marking rules (shared, `src/lib/marking`):** a case-only difference is accepted with a note (changed by plan 13; originally case-sensitive). Outcomes: `correct`, `accepted-with-note`, `wrong`. Accepted-with-note covers `ae/oe/ue` for `ä/ö/ü` and `ss` for `ß`, each spelled out as a separate rule, plus `case`. Typos count as `wrong` in v1. Original rationale for case-sensitivity: German capitalisation carries meaning (*das Essen* vs *essen*); plan 13 chose to teach it with a note instead of marking it wrong.
12. **Content ids are explicit, stable, never reused**, enforced unique across all files by validation. Deleted items keep their progress records, which are ignored at read time.
13. **Progress storage format carries a `schemaVersion`** in IndexedDB and in exports, with a migration hook. Card `suspended` is a field of ours, separate from FSRS state.
14. **Single source of truth for content types:** a schema library (e.g. Zod) with TypeScript types inferred from it, not hand-maintained twice. Library chosen and verified in module 2.
15. **Day boundary: local midnight.** A shared injectable clock lives in `src/lib/time`, used by the scheduler, queue limits and streaks.
16. **Safari storage wipe:** call `navigator.storage.persist()` and nudge export in module 3; decide on PWA install in module 9.
17. **No hosted CI.** You never push from here, so `verify` (lint, svelte-check, vitest, build, content validation, Playwright) is the gate, declared in `AGENTS.md`. Playwright browser downloads may hit sandbox limits; documented there.
18. **Hosting is out of scope** beyond a static-build config in module 9.
19. **Content reviewer and targets (approved as recommended):** you review; about 300 words and 15 grammar points per level. Targets guide module 8; they are not a CI gate.

## Cycles (modules; each is a sequence of green commits with its own plan)

Dependencies: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 9. Module 8 runs in parallel after module 2. Every module leaves the suite green.

1. **Project scaffold and tooling.** Scaffold, so there is no red unit test; the gate is a Playwright check that `/` renders.
   - Change: `mise.toml` (Node 24+), SvelteKit with `adapter-static` (decision 4), Vitest, Playwright, lint, `svelte-check`, `AGENTS.md` with the verify gate.
   - Files: `mise.toml`, `package.json`, `svelte.config.js`, `vite.config.ts`, `AGENTS.md`, `src/routes/+layout.ts`, `src/routes/+page.svelte`.

2. **Content model and validation.**
   - Failing test: a bad fixture (missing level, empty accepted answers, duplicate id across two files, sentence without exactly one gap marker, multiple-choice item with no distractors) fails with specific errors; a good fixture passes.
   - Change: schema with inferred types for `Word`, `GrammarPoint` and `GrammarItem` (distractors, accepted variants, gap marker); `validate-content` script (integrity only); build step excluding `reviewed: false`; `released` level flag; small unreviewed A1 seed set.
   - Files: `src/lib/content/*`, `content/<level>/*.json`, `scripts/validate-content.ts`, `scripts/content-report.ts`.

3. **Progress storage and levels.**
   - Failing test: a `ProgressStore` contract test on `fake-indexeddb`: save a review record, read after reopen; export then import round-trips; an export with an older `schemaVersion` migrates.
   - Change: `ProgressStore` interface, IndexedDB implementation, `schemaVersion` and migration hook, `suspended` flag, level selection, JSON export/import, `storage.persist()` request and export reminder.
   - Files: `src/lib/progress/*`, `src/routes/settings/*`.

4. **Shared marking and time.**
   - Failing tests, one per commit: exact answer is `correct`; `Strasse` for `Straße` and `ae` for `ä` are `accepted-with-note`; wrong case is `wrong`; any listed variant is accepted. Separately, the injected clock and local-midnight day boundary.
   - Change: pure functions only.
   - Files: `src/lib/marking/*`, `src/lib/time/*`.

5. **Scheduler and flashcards.**
   - Failing tests, in order: scheduler wrapper (Good gives a later due date than Again at a fixed clock); queue builder (new-card limit, due first); study page (e2e: three cards in the store, grading persists a review and advances); then English→German typed mode, then gender drill.
   - Change: `Scheduler` over `ts-fsrs`, queue builder, deck browser by level/topic, reveal-and-grade and typed modes, both directions, gender drill, suspend, session summary.
   - Files: `src/lib/scheduling/*`, `src/routes/flashcards/*`, `src/lib/flashcards/*`.

6. **Grammar review.**
   - Failing tests, in order: scheduling per grammar point rotates to a different sentence; a wrong answer re-queues the point sooner than a right one; multiple-choice marking; typed-gap marking via `src/lib/marking`; explanation page renders.
   - Change: grammar-point browser by level, multiple-choice and typed gaps, feedback with rule explanation, scheduling per point. No word-order exercises.
   - Files: `src/routes/grammar/*`, `src/lib/grammar/*`.

7. **Home dashboard and streaks.**
   - Failing test: the streak counts consecutive days with at least one review and resets after a missed day, using the injected clock.
   - Change: per-level progress, due counts per module, "continue" shortcuts.
   - Files: `src/routes/+page.svelte`, `src/lib/stats/*`.

8. **Content build-out, A1 to B2.** Process module; can run alongside 3–7 once module 2 lands.
   - Failing test: validation fails on an integrity error in a content batch (the module-2 checks run over the real content); a level marked `released` with `reviewed: false` items fails. No volume gate.
   - Change: per-level batches drafted, reviewed by you, flagged reviewed, then the level marked `released`. One commit per batch.
   - Files: `content/**`.

9. **Accessibility, PWA decision, deployment.**
   - Failing test: axe via Playwright passes on each main page; a keyboard-only run through a flashcard and a grammar session.
   - Change: fixes found; PWA install decision (Safari storage wipe, decision 16); static-host config with the right `trailingSlash`.
   - Files: various, deploy config.

Later, outside this roadmap: word-order exercises, accounts and sync (Node adapter, SQLite, auth, a second `ProgressStore`), daily goal, mixed-level study.

## Tests touched by user-visible text

None (greenfield repository; no tests exist yet).

## Deviations

