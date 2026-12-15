# Plan 10: A1 content pilot (first batch of module 8 of plan 1)

Implements the first batch of module 8 of `docs/plans/1-german-review-site.md`: a small, reviewable slice of A1 content, drafted by me and reviewed by the user, so the first shipped build is not empty. No code change. A1 is not released here.

## Problem

- `content/` holds one deck (`content/a1/words/food.json`, 6 words) and one point (`content/a1/grammar/sein-present.json`, 3 items), all `"reviewed": false`. `content/levels.json` is `{ "released": [] }`.
- A build drops unreviewed content (AGENTS.md, Content), so a build of `content/` ships no A1 study material today.
- Plan 1 decision 19 sets targets of about 300 words and 15 points per level, as a guide and never a CI gate (decision 9). This pilot is a small slice of that.
- What pins the real tree: `src/lib/content/seed.test.ts` (it validates, and A1 has a deck and a point) and `npm run validate-content` over `content/`. `src/lib/content/cli.test.ts` runs `content-report` over `content` and checks only that each level has a line. No test pins any German text or any count.
- Module 8's failing tests in plan 1 already exist: `seed.test.ts` validates the real tree, and `validate.test.ts` has the "released levels" block. So every content cycle here is a guard, not a red test. These are data changes, and the guards can fail.
- The schema cannot judge German. It checks shape, ids, one gap per sentence, a noun's article, and no accepted answer among the distractors (`src/lib/content/schema.ts:23-26,52`). Correctness of the German rests on the user's review.
- Facts that shape the drafting (read from source):
  - Ids match `^[a-z0-9]+(-[a-z0-9]+)*$`, ASCII only, and are unique across all files (`validate.ts:35-50`).
  - `GrammarPractice.svelte` shows only the sentence before the answer; the translation appears in the feedback.
  - Typed English-to-German cards accept only the lemma, case-sensitive, with no punctuation stripping (`src/lib/flashcards/typed.ts:10-13`).
  - `choiceOptions` feeds a keyed `{#each}`, so duplicate options throw at run time, and the validator does not check for them.
  - `fillGap` replaces only `___`, so a bracketed hint stays in the filled sentence.
  - `load.ts:16-19` sorts files by path, so decks and points show in file-name order.
- Unverified assumption: that the dev server shows unreviewed content and `build` drops it. It is taken from AGENTS.md; the Vite plugin was not read.

## Decisions

1. **Pilot size: 4 topics, about 40 words, 3 points** (user choice). Small enough to review in one sitting.
2. **Topics:** `food` (extend to 10), `greetings` (10, including Bitte, Danke and Entschuldigung; user choice), `family` (10), `numbers` (10, eins to zehn).
3. **Points:** `sein-present` (extend to 5 items), `haben-present` (5 items), `regular-verbs-present` (5 items, whole verb form as the gap with the infinitive in brackets).
4. **Review flow: the user reviews, I flip** (user choice). I commit drafts as `reviewed: false`, one commit per topic or point. The user reads them in dev, sends corrections, and I flip a batch to `reviewed: true` in its own commit. I never mark content reviewed on my own.
5. **Done when every batch is reviewed and flipped** (user choice). The plan, and its branch, wait for the review. A batch the user rejects outright is dropped, not left unreviewed.
6. **No release** (user choice): `released` stays empty. Decision 9 of plan 1 releases a level only when its content is complete.
7. **Read in the app in dev** (user choice): no new script.
8. **Display order is alphabetical by file name** (user choice, accepted): decks show family, food, greetings, numbers; points show haben, regular verbs, sein. No renaming, because the filename must equal the topic or point id.
9. **Ids.** ASCII only: ä→ae, ö→oe, ü→ue, ß→ss, spaces→`-`, lowercase. New word ids are listed per cycle. New item ids are `<point>-<subject>`, and for regular verbs `regular-verbs-present-<verb>-<subject>`. Ids are permanent once shipped.
10. **Every word has `gloss` and `example`.** Examples use the lemma itself (for example `Eins plus eins ist zwei.`, not `ein`). A noun with no normal plural (Wasser, Milch, Käse) has no `plural`.
11. **Gloss rules, because en-de typed cards accept only the lemma.** A gloss is unique in its deck and names the register when two words overlap ("hello (informal)", "good day (formal greeting)", "bye (informal)", "goodbye (formal)"). A lemma carries no `!` or other punctuation and is the one accepted spelling (`Tschüss`, not `Tschüs`).
12. **Entschuldigung is a `phrase`**, not a noun, so it stays out of the gender drill.
13. **Gap sentence rules.**
    - The learner sees no translation before answering, so a sentence must be unambiguous alone.
    - Never use `Sie` or `sie` as the subject of a gap sentence; use a name or a noun (`Anna ___`, `Die Kinder ___`) for the third person.
    - A gap is never the first word, because a case-only difference is accepted with a note (plan 13), so a gap where case carries meaning would accept the wrong word.
    - A choice distractor is never correct German for the sentence as shown, never repeats `accepted[0]`, and is distinct from the other distractors.
14. **Regular verbs** are limited to wohnen, machen, lernen, spielen, kaufen, kommen, gehen. No stems in -t/-d, -s/-ß/-z, or -eln/-ern.
15. **The bracketed infinitive stays in the feedback** ("Ich wohne (wohnen) in Berlin."). Accepted.
16. **A batch is flipped as a whole.** The existing 6 food words and 3 `sein-present` items are reviewed with their batch. If one word is disputed, it is fixed in that batch or dropped; an id that has not shipped may be reused.
17. **Growing `sein-present` from 3 to 5 items changes which sentence shows for existing dev progress.** Harmless: nothing has shipped.
18. **Guard commands for every content cycle:** `npm run format`, `npm run lint`, `npm test`, `npm run validate-content`. Prettier checks JSON, so `lint` is the gate most likely to catch a slip.

## Cycles (one commit each, suite green at every commit)

1. **Extend `food` to 10 words (guard).** Add `wasser` (das Wasser, water), `milch` (die Milch, milk), `kaese` (der Käse, cheese), `ei` (das Ei, plural Eier, egg), each with a gloss and an example. `reviewed: false`. Files: `content/a1/words/food.json`.
2. **`greetings` deck, 10 phrases (guard).** `hallo` (hello (informal)), `guten-morgen` (good morning), `guten-tag` (good day (formal greeting)), `guten-abend` (good evening), `gute-nacht` (good night), `tschuess` (bye (informal)), `auf-wiedersehen` (goodbye (formal)), `bitte` (please), `danke` (thank you), `entschuldigung` (sorry, excuse me). `pos: "phrase"`, no article, each with an example. Files: `content/a1/words/greetings.json`.
3. **`family` deck, 10 nouns (guard).** `familie`, `mutter`, `vater`, `bruder`, `schwester`, `kind`, `sohn`, `tochter`, `grossmutter`, `grossvater`, each with article, plural, gloss and example. Files: `content/a1/words/family.json`.
4. **`numbers` deck, 10 words (guard).** `eins`, `zwei`, `drei`, `vier`, `fuenf`, `sechs`, `sieben`, `acht`, `neun`, `zehn`; `pos: "other"`, glosses `one` to `ten`, each example using the word itself. Files: `content/a1/words/numbers.json`.
5. **Extend `sein-present` to 5 items (guard).** Add `sein-present-er` (typed, a name as subject) and `sein-present-ihr` (choice). Existing ids stay. Files: `content/a1/grammar/sein-present.json`.
6. **`haben-present` point, 5 items (guard).** Explanation of ich habe, du hast, er/sie/es hat, wir haben, ihr habt, sie/Sie haben. Items `haben-present-ich`, `-du`, `-anna`, `-wir`, `-kinder`, typed and choice. Files: `content/a1/grammar/haben-present.json`.
7. **`regular-verbs-present` point, 5 items (guard).** Endings -e, -st, -t, -en, -t, -en. Items such as `regular-verbs-present-wohnen-ich`, `-machen-du`, `-lernen-anna`, `-spielen-wir`, `-kommen-kinder`, from the whitelist in decision 14. Files: `content/a1/grammar/regular-verbs-present.json`.
8. **User review, one cycle per batch: 8a food, 8b greetings, 8c family, 8d numbers, 8e sein-present, 8f haben-present, 8g regular-verbs-present.** Each:
   - The user reads the batch in dev (`npm run dev`) and sends corrections.
   - "Fix <batch> after review": one commit, skipped when there are no corrections.
   - "Mark <batch> reviewed": one commit that sets `reviewed: true` on every word, or on the point and all its items.
   - Guards: the commands in decision 18.
   - Files: the batch's file under `content/a1/`.
9. **Final check (guard).** `npm run verify` exits 0 and `npm run content-report` shows A1 with every word, point and item reviewed. Record both under "Final results" in Deviations.

## Tests touched by user-visible text

None. `src/lib/content/seed.test.ts` and `src/lib/content/cli.test.ts` check validity and a line per level, not text or counts. The e2e build uses `e2e/content`, which this plan does not touch.

## Deviations

- `bc0cf7b` (outside the content-only scope): `npm run dev` failed with "Failed to resolve import .../content from virtual:content", because the plugin called `addWatchFile` on the content directory and Vite 8 resolves a watched path as an import. The plugin now watches each `.json` file. Reproduced on a second dev server before the fix; the e2e tests build, so they could not catch it. Files added after the dev server starts need a restart.

- `a99edb8` (beyond Decision 3, which gives the bracketed infinitive only to regular verbs): after the dev review the user asked for the grammar to name the verb it tests, so `(sein)` or `(haben)` was added to all 10 sein and haben gap sentences. It fixes batches 8e and 8f in one commit, not one "Fix after review" commit each.

### Final results

- `npm run verify` exits 0 (323 unit tests, 86 e2e tests).
- `npm run content-report`: A1 words 40/40 reviewed, points 3, items 15/15 reviewed, not released. A2, B1 and B2 are empty.
