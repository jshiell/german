# Plan 17: Complete the A1 content

Second batch of module 8 of `docs/plans/1-german-review-site.md`, after the pilot in `docs/plans/10-a1-content-pilot.md`. Content only. Drafted by me, reviewed by the user, as in plan 10.

**Prerequisites, each its own plan, implemented first:** plan 15 (validator checks for duplicate choice options and duplicate glosses in a deck) and plan 16 (an explicit content order). Plan 15 is merged and plan 16 is implemented on its branch. This plan was written as 15 and renumbered when the review split off the code work.

## Problem

- A1 holds 40 words in 4 decks (`content/a1/words/{family,food,greetings,numbers}.json`, 10 each) and 3 points (`content/a1/grammar/{haben-present,regular-verbs-present,sein-present}.json`, 5 items each), all reviewed. `content/levels.json` is `released: ["A1"]` plus the `order` plan 16 adds.
- Plan 1 decision 19 sets targets of about 300 words and 15 points per level, as a guide and never a gate (decision 9). The user asked for the full target.
- A released level may hold no unreviewed content: `src/lib/content/validate.ts:31` adds a "released but not reviewed" error for each unreviewed word, point and item. New drafts are unreviewed, so with A1 released the gate would fail. The user chose to un-release A1 while drafting and re-release it at the end. No route or component reads `released` (it feeds only validation, `scripts/content-report.ts:13` and `selectReviewed`), so un-releasing has no user-visible effect. Nothing ships unreviewed because `build` filters to reviewed content (`src/lib/content/vite-plugin.ts:42-48`: `serve` returns everything, `build` calls `selectReviewed`).
- What pins the real tree: `src/lib/content/seed.test.ts` (validates `content/`; A1 has a deck and a point), `src/lib/content/virtual-content.test.ts` (loads `virtual:content` from the real `content/` and asserts the ids `sein-present` and `food` exist), and `npm run validate-content`. `src/lib/content/cli.test.ts:20` checks only a line per level. No test pins German text or counts. `vite-plugin.test.ts` and the e2e specs use `e2e/content`.
- The schema checks shape only: the id pattern (`schema.ts:8-10`), a noun's article (`:23-26`), one `___` per sentence (`:36-38`), no accepted answer among distractors (`:52-55`). Id uniqueness is in `validate.ts:35-50`. It cannot judge German; correctness rests on the user's review.
- The learner sees only the sentence before answering; the explanation appears only after (`GrammarPractice.svelte:179`). So an unbracketed gap such as `Ich habe ___ Bruder.` accepts den, einen, meinen and keinen, and typed items would mark valid German wrong.
- Order is file-name order: `load.ts:15-19` sorts by path, and `buildPointQueue` takes new points "in content order" (`grammar/queue.ts:17`), the home "Study N cards" link goes to the first non-empty deck (`stats/due.ts:44-50`). Alphabetical order would give a new learner accusative and modal-koennen before sein. Plan 16 fixes this.
- The gate builds only `e2e/content` (`package.json` `test:e2e`), so a build of the real `content/` is never exercised. Duplicate choice options throw at run time in the keyed `{#each}`; plan 15 makes the validator catch them.
- A topic shows raw in the deck tile (`flashcards/+page.svelte:45`), the `<h1>` and the `<title>` ("Study verbs-daily – German Review"), so topics are single words.
- Existing word ids (never reuse): acht apfel auf-wiedersehen bitte brot bruder danke drei ei eins entschuldigung essen familie fuenf grossmutter grossvater gute-nacht guten-abend guten-morgen guten-tag hallo kaese kaffee kind milch mutter neun schwester sechs sieben sohn suppe tochter trinken tschuess vater vier wasser zehn zwei. Point ids: haben-present, regular-verbs-present, sein-present.
- Carried from plan 10: typed en-de cards accept only the lemma, so glosses are unique within a deck; `fillGap` keeps a bracketed hint in the filled sentence; `mark` accepts a case-only difference with a note (plan 13).
- Unverified: whether a build was ever deployed publicly (`docs/deploy.md` gives no URL or status); I assume no id has shipped outside this machine. The German judgements in the drafts are mine and are checked only by the user's review.

## Decisions

1. **Scope: 25 new decks of 7 to 12 words (260 words) and 12 new points of 5 items (60 items).** User's answer (full target). Expected totals 300 words, 15 points, 75 items; these are reported at the end, not asserted, so a dropped word does not fail the plan.
2. **Un-release A1 in the first commit, re-release in the last** (user's answer). Drafts are `reviewed: false`.
3. **Review flow: the user reviews, I flip.** I never set `reviewed: true` on my own. Six review batches (see cycles), each flipped in one commit after corrections.
4. **Decks, single-word topics (recommended; override at approval).** `animals`, `body` (12), `clothes`, `colours` (adjectives), `days` (7), `months` (12), `rooms`, `furniture`, `town`, `transport`, `school`, `jobs`, `hobbies`, `weather` (12, includes the four seasons), `shopping`, `restaurant` (12, includes drinks), `time` (adverbs and phrases: heute, morgen, gestern, jetzt, immer, nie, ...), `travel`, `health`, `adjectives` (12), `verbs` (12 common daily verbs, not essen or trinken), `movement` (verbs of going and travelling), `questions` (9 W-words), `countries` (12, countries and languages), `teens` (11 to 20, `pos: "other"`). The rest are 10 each. `drinks` and `months-seasons` from the first draft are folded into `restaurant`, `months` and `weather`.
5. **Points (recommended; override at approval).** `definite-articles`, `indefinite-articles`, `accusative`, `negation`, `stem-changing-verbs`, `w-questions`, `modal-koennen`, `modal-moechten`, `separable-verbs`, `plural-nouns`, `possessives`, `prepositions-place`. `word-order` is dropped because a one-gap item cannot test word order. Personal pronouns are covered inside the sein, haben and regular-verb points and telling the time by the `time` deck.
6. **Every gap carries a bracket cue** (user-approved review finding). Verb gaps: the infinitive. Articles: the English (`(the)`, `(a)`). Accusative: the nominative form (`(der)` for `den`). Negation: `(not a)` or `(not)`. Possessives: the owner (`(ich)`). Prepositions: the English (`(on)`). W-questions: an answer clause in the sentence (`___ wohnst du? Ich wohne in Berlin.`, still one `___`). A distractor is never correct for the sentence and its cue.
7. **The "gap is never the first word" rule is narrowed** (user's answer): a gap may be first when its capital and lower-case forms mean the same (W-words, articles), so the case-note rule cannot accept a wrong word. Never for `Sie`/`sie`.
8. **Separable verbs: gap the conjugated stem and print the prefix after the sentence** (`Ich ___ um sieben Uhr auf. (aufstehen)`), so the schema's single `___` holds.
9. **Id and ownership rules.** Each word has one owning deck. Words spelled alike get distinct ids: the adverb `morgen`, the noun `der-morgen`; the adjective `deutsch`, the language `deutsch-sprache`. Gendered pairs and nationalities: one form only. No plural-only nouns as `noun`. Countries used without an article are `pos: "other"`; `die Schweiz` and `die Tuerkei` are nouns. Near-synonyms get glosses that tell them apart (gehen "to go (on foot)", fahren "to go (by vehicle)"). Plan 10's other rules (ASCII ids, `gloss` and `example` on every word, the example uses the lemma, unique glosses per deck, no punctuation in a lemma, no `Sie`/`sie` gap subject) apply unchanged.
10. **Item ids** are `<point>-<tag>`, unique across the tree. At least two typed and two choice items per point.
11. **Per-cycle checklist** (kept even after plan 15 automates two checks): distinct choice options, unique glosses in the deck, no existing id reused, a cue on every gap, distractors wrong for the sentence.
12. **Branch `17-complete-a1-content`.** `main` stays released while the branch is open.
13. **Review batches are small.** A decks 1 to 6, B decks 7 to 12, C decks 13 to 18, D decks 19 to 25, E points 1 to 6, F points 7 to 12. A batch the user rejects outright is dropped (plan 10 decision 5); a batch that stalls leaves the branch open and A1 unreleased.
14. **Guard commands for every content cycle:** `npm run format`, `npm run lint`, `npm test`, `npm run validate-content`. `npm run verify` runs in the first and last cycles and after each flip.
15. **Ordering.** Each deck and point cycle appends its id to `order.A1.decks` or `order.A1.points` in `content/levels.json` in the same commit, which the seed test from plan 16 enforces (every A1 deck and point must be listed).

## Cycles (one commit each, suite green at every commit)

Prerequisite: plans 15 and 16 are merged. Every content cycle is a guard, not a red test: the validator and `seed.test.ts` already check shape and uniqueness and can fail. Files are under `content/a1/`.

1. **Un-release A1 (guard).** `content/levels.json` changes only `released`, to `[]`, and keeps `order`. Run `npm run verify`. Files: `content/levels.json`.
2. **Decks 1 to 6, one commit each:** animals, body, clothes, colours, days, months. `words/<topic>.json`, `"reviewed": false`.
3. **Decks 7 to 12:** rooms, furniture, town, transport, school, jobs.
4. **Decks 13 to 18:** hobbies, weather, shopping, restaurant, time, travel.
5. **Decks 19 to 25:** health, adjectives, verbs, movement, questions, countries, teens.
6. **Points 1 to 6, one commit each:** definite-articles, indefinite-articles, accusative, negation, stem-changing-verbs, w-questions. `grammar/<point>.json`, explanation and 5 items.
7. **Points 7 to 12:** modal-koennen, modal-moechten, separable-verbs, plural-nouns, possessives, prepositions-place.
8. **User review, per batch A to F.** Each: the user reads the batch in dev (`npm run dev`, restarted after new files) and sends corrections; "Fix batch X after review" (one commit, skipped when none); "Mark batch X reviewed" (one commit setting `reviewed: true` on every word, or on the point and its items). Guards: Decision 14.
9. **Re-release A1 and final check (guard).** `content/levels.json` changes only `released`, back to `["A1"]`, and keeps `order`. `npm run verify` exits 0, `npm run content-report` shows A1 all reviewed and released, and `npm run build` on the real `content/` succeeds and is served (`npx sirv build --single 200.html`) for a manual smoke test of a deck, a study session and a point. Record totals and results under "Final results" in Deviations. Files: `content/levels.json`.

## Tests touched by user-visible text

None change. `src/lib/content/seed.test.ts` gains plan 16's order-completeness test, which every deck and point cycle must keep green. `src/lib/content/seed.test.ts`, `src/lib/content/cli.test.ts` and `src/lib/content/virtual-content.test.ts` check validity, a line per level and two ids (`sein-present`, `food`), which stay. Plans 15 and 16 own their own test changes.

## Deviations

- Cycle 8: the user replied "reviewed, continue" after plan 18 corrected the drafts, with no per-batch corrections, so no "Fix batch X after review" commits exist. I read that as sign-off for all six batches and flipped them in six commits (9ddf5bd, d7a7bb4, e30f611, e2d5a68, 9814a3a, 0690968).
- Plan 18 (`docs/plans/18-a1-review-corrections.md`) corrected the drafts before the review; it adds one item to `prepositions-place`.
- Final results: A1 has 300 words (300 reviewed), 15 points, 76 items (76 reviewed), released. `npm run verify` exits 0 (187 e2e, 353 unit). `npm run build` on the real `content/` succeeds and the bundle contains the new content. The manual browser smoke test (serving with `npx sirv build --single 200.html`) was not done by me; it is left to the user.
