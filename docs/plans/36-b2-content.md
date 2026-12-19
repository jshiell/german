# Plan 36: B2 content

Content for level B2: about 440 words in about 40 decks and 20 grammar points of 5 items, drafted by me, checked by a language review, reviewed by the user in batches, then released. Same shape as plans 21 to 24 and 33 to 35. Content only; no app code changes, one test widening. Implement on a new branch `36-b2-content` from main.

## Problem

- `content/` holds A1 (368 words, 15 points), A2 (441 words in 43 decks, 22 points, 129 items) and B1 (468 words in 42 decks, 24 points, 120 items), all reviewed and released (`content/levels.json:2`, `released: ["A1","A2","B1"]`). `npm run content-report` prints B2 as 0 words, 0 points, not released. `LEVELS` already lists B2 (`src/lib/levels.ts:1`).
- The user chose a B1-sized B2 in one plan, the standard 20-point grammar set and general B2 vocabulary themes (this conversation).
- B2 starts unreleased, so there is no un-release step: `validate.ts:40-42` checks only released levels, `build` drops unreviewed content, `serve` shows it. A learner who picks B2 sees an empty list until release; routes filter by the stored level (verified for A2 in plan 21, for B1 in plan 33). No code changes.
- What pins the real tree: `seed.test.ts` loops over `LEVELS` for the order-coverage test (`:17`), explanation length (`:28`) and the gap-first capital rule (`:37`). The typed-cue guard (`:55`) and the strong-verbs gloss test (`:70`) are B1 only. The determiner guard `DETERMINER_ITEMS` pins B2 at 0 (`:97-102`): every B2 item whose `accepted` answer, lowercased, is in `DETERMINERS` (`:78-86`) needs `noun` unless exempt, and bumps the B2 count in the same commit. `report.test.ts:69` and `cli.test.ts:23` use fixtures or only print a line per level, so B2 content does not touch them. e2e builds from `e2e/content` (A1 only), so it is unaffected.
- Lessons from plans 34 and 35 that this plan builds in, because the B1 review found them after the fact: explanations and items must not copy each other or another point's examples; a typed cue must not contain its answer (the guard compares only the first cue word, so the check here is wider); glosses clash across words of one deck (`einfach`); `damit` needed a re-gloss when two words overlapped. These checks run before each commit, not in a later review.
- Plan 33 left out of B1: relative pronouns after a preposition, `ohne/statt ... zu`, adjectives as nouns, and the Konjunktiv I/Partizip scope (plan 33 decision 13). They are in the B2 set. Plan 35 put `passive-modal-past` and `two-part-connectors` at B1, so B2 passive is Perfekt, Zustand and substitutes only.
- Known, out of scope: the daily new-item allowance is shared across levels (`scheduling/queue.ts:21-35`).
- Unverified: the German and English in my drafts is mine, checked by the language review and the user. The B2 grammar set is my list, not a CEFR syllabus check. I assume no B2 id has shipped.

## Decisions

1. **Scope** (user's answer): one plan, about 40 decks (~440 words, 11 each) and 20 points of 5 items (100 items). Totals are reported at the end, not asserted.
2. **Grammar set** (user's answer: standard B2 set), in cycle order:
   - F: `konjunktiv2-past` (hätte/wäre + Partizip II, past unreal), `konjunktiv1-indirect` (indirect speech, er sei/habe/gehe, with the Konjunktiv II substitute), `passive-perfekt` (ist/wurde ... worden), `zustandspassiv` (sein + Partizip II, result), `passive-substitutes` (sich lassen + infinitive, -bar, sein + zu).
   - G: `concessive-connectors` (obgleich, wenngleich, zwar ... aber), `consecutive-connectors` (sodass, indem, falls, sofern), `genitive-prepositions-b2` (aufgrund, infolge, dank, angesichts, innerhalb), `ohne-statt-zu` (ohne zu, (an)statt zu, ohne dass), `nominalisation` (verb to noun phrase: wegen der Verspätung for weil er sich verspätet).
   - H: `relative-with-preposition` (mit dem, für die, an dem), `relative-was-wo` (alles, was, nichts, was; wo for places, in the sense of a place or time), `partizip-attributes` (der laufende Motor, das gekaufte Buch), `adjectives-as-nouns` (der Angestellte, etwas Neues), `double-infinitive` (hat gehen können, hätte kommen sollen, verb-last order).
   - I: `modal-verbs-subjective` (müsste/dürfte/soll/will for presumption and report), `futur-ii` (wird gegangen sein), `lassen` (lassen + infinitive, causative), `verbs-with-prepositions-b2` (beruhen auf, verzichten auf, abhängen von; a different set from B1 `verbs-with-prepositions`), `nouns-with-prepositions` (die Angst vor, das Interesse an, die Lust auf).
   - Each explanation names the B1 or A2 point it builds on (`konjunktiv2-unreal`, `passive-present`, `passive-modal-past`, `relative-nominative` to `-dative`, `genitive-prepositions`, `verbs-with-prepositions`, `infinitive-zu`, `da-compounds`) and does not re-drill it.
3. **Decks** (user's answer: general B2 themes). Single-word topics in the A1 to B1 manner, 11 words each, core themes first so the home study link starts with them. Cycle 0 drafts the full lists. Names and batches (filenames are per level, so they do not clash with B1, but each is distinct anyway):
   - A: `politics`, `law`, `finance`, `business`, `careers`, `research`, `social-issues`, `migration`
   - B: `press`, `technology-b2`, `medicine`, `psychology`, `lifestyle`, `energy`, `agriculture`, `ecology`
   - C: `culture`, `literature`, `history`, `ethics`, `tourism`, `urban-planning`, `infrastructure`, `sport`
   - D: `abstract-nouns`, `development`, `cause-effect`, `comparison`, `time-sequence`, `moods`, `behaviour`, `communication`
   - E: `verbs-prepositions-b2`, `nouns-prepositions`, `verbs-formal`, `verbs-prefix`, `adjectives-formal`, `adjectives-participles`, `connectors-adverbs`, `fixed-phrases` (verb + noun, single lemma with the noun in the gloss, such as `Entscheidung treffen`; see decision 9)
   - Cycle 0 may rename or resize a deck; the total stays about 40 decks and 440 words.
4. **Release flow, same as A2 and B1:** B2 is not released while drafting. Drafts are `reviewed: false`. The language review (decision 11) fixes land first. The user reviews in batches; I flip `reviewed` only on the user's message, one flip commit per batch. B2 is released in the last commit. A rejected deck or point is removed together with its `order.B2` entry in one commit.
5. **Order:** each deck or point commit appends its id to `order.B2.decks` or `order.B2.points` in `content/levels.json` (the first creates `order.B2`), in the same commit as the file. `seed.test.ts:17` enforces it.
6. **Determiner guard and `noun`**, as plan 33 decision 6:
   - Every item whose `accepted` answer is in `DETERMINERS` carries `noun`, and the commit bumps `DETERMINER_ITEMS` B2 by that number. The commit body states the expected count; `npm test` runs before the commit.
   - A relative pronoun item (`der die das dem den`) carries `noun` = the antecedent, in the nominative, as a whole word of the sentence. `deren`/`dessen` are not in `DETERMINERS` and carry no `noun` unless the antecedent is clear. A preposition + pronoun answer (`mit dem`) is not in `DETERMINERS` and is not counted.
   - A genitive article gap uses a feminine or plural noun only (no `-s` ending); a masculine or neuter genitive is a choice item with whole-phrase options.
   - An id goes into `EXEMPT_FROM_NOUN` only for a stated reason (the usual error is not gender), recorded in Deviations.
7. **Item style:**
   - Every typed gap has a bracket cue, in English (a gloss, a pair or "the missing word"); the cue never contains the answer in any form, checked in full, not just the first cue word.
   - A choice item may omit the cue where the sentence is clear (as 47 of 66 B1 choice items do, `35-b1-gaps.md` Deviations); one that needs a sense cue has it.
   - Whole-word gaps only; at least two typed and two choice items per point; a distractor is never correct for the sentence and cue; a gap may start the sentence only when every option is capitalised (seed test); no `Sie`/`sie` gap subject; item ids `<point>-<tag>`; typed items accept every correct variant (`umso`/`desto`-style).
   - A script checks that no item sentence or answer, and no explanation example, repeats another item, another point's explanation example or a word example (containment both ways). Run before every commit.
   - Per-point patterns:
     - `konjunktiv1-indirect`: gap the verb form (typed) or choose between Konjunktiv I, II and indicative (choice, with the report context in the sentence); `sei` and `habe` for the common cases; no item that needs a Konjunktiv I form identical to the indicative (`sie gehen`) unless the sentence marks it.
     - `konjunktiv2-past`: gap `hätte`/`wäre` or the participle; every item carries a past time marker; `würde` is a distractor only where the cue rules it out.
     - `passive-perfekt`, `zustandspassiv`: gap `worden`/`geworden`, `ist`/`wurde`, or the participle; no agent (`von`) items; the Zustand items choose between Vorgang and Zustand with a sense cue.
     - `*-connectors`, `ohne-statt-zu`: conjunction gaps are choice items; typed items gap the verb or `zu`; no item tests word order alone.
     - `relative-with-preposition`: the gap is the preposition + pronoun (choice, whole-phrase options) or the verb; the cue names the noun referred to.
     - `partizip-attributes`, `adjectives-as-nouns`: gap the whole inflected word, never a bare ending.
     - `double-infinitive`: gap the verb group as one typed answer (`gehen können`) or choose among forms; no item tests only word order.
     - `modal-verbs-subjective`: each item's sense (presumption or report) is clear from a cue or context, so only one modal fits.
     - `futur-ii`, `lassen`: gap `werden`/`sein` or the infinitive; one answer per item.
     - `verbs-with-prepositions-b2`, `nouns-with-prepositions`: gap the preposition (choice); the case of the following noun is not tested; avoid `Auf was`/`Für was` style distractors.
8. **Gloss, overlap and homograph rules** as plans 21, 33 and 35: a scratchpad script (`clash`) checks every B2 lemma, id, gloss (split on " / ") and `alternatives` (bare form) case-insensitively against all A1, A2 and B1 content and across B2 decks before each deck commit. An existing word is dropped, never re-added; homographs get one owning deck and distinct ids; glosses are unique within a deck. The script lives in the scratchpad, not the repo.
9. **Multi-word lemmas:** only `fixed-phrases` and `verbs-prepositions-b2` use them (lemma `verzichten auf`, id `verzichten-auf`; B1 `verbs-prepositions` does the same). A noun with a fixed preposition in `nouns-prepositions` uses the noun lemma with its article and puts the preposition in the example, not the lemma, so the typed answer is the noun alone. A `fixed-phrases` lemma is the full phrase and its typed answer is the phrase. `alternatives` are listed in cycle 0.
10. **Examples:** a verb's example shows the changed form for stem-changing verbs and the Perfekt for irregular verbs where that is the point; nouns carry article and `plural` where one exists; plural-only nouns are `pos: "other"` with their article. Examples use B2-level grammar naturally but never copy an item or explanation example.
11. **Language review before the user's review** (new in this plan; accept or drop at approval): after cycle 9, an `Opus` plan-reviewer reads every B2 word and point and writes `docs/b2-review.md` (errors, translations, glosses, explanations, distractors). I fix what it finds in commits recorded in Deviations. Plans 33 and 34 show that this review found about 35 errors in B1 after the user had read it; running it first spends the user's time on content that is already clean. The user may skip it.
12. **Review batches:** deck batches A to E, point batches F to I (decision 2). Each: the user reads it in dev (restart after adding files), sends corrections, I commit "Fix batch X after review" (skipped if none), then "Mark batch X reviewed" on the user's message.
13. **Guard commands for every content cycle:** `npm run format`, `lint`, `check`, `test`, `validate-content`; `npm run verify` after the first deck, the last commit and each flip.
14. **Out of scope:** UI, new exercise types, word-order items, C1 grammar, any change to A1, A2 or B1 (a B1 gap found on the way goes into a note for a later plan), the shared new-card allowance.

## Cycles (one commit each, suite green at every commit)

0. **Word lists (no commit; plan edit, a second `/review-plan`, then your approval).** Add a `## Word lists` section: lemma, id and gloss for every deck, deck sizes, the batch split, homograph allocation, the multi-word lemma conventions (decision 9) and `alternatives`. The `clash` script runs over A1, A2, B1 and the lists: 0 clashes before approval. Deviations go in Deviations.
1. **Widen the typed-cue guard to B2 (guard).** In `seed.test.ts:55`, loop the cue-echo test over `['B1','B2']` with `it.each`. It passes at once (no B2 typed items yet), so it is a guard, not red; it then covers every later cycle. Files: `src/lib/content/seed.test.ts`.
2. **Batch A decks, one commit each.** `content/b2/words/<topic>.json`, `"reviewed": false`, plus the `order.B2.decks` entry (the first commit creates `order.B2`). Run `npm run verify` after the first. Failing check: `seed.test.ts:17` is red for B2 until the entry is in the same commit, so file and entry go together.
3. **Batch B decks.**
4. **Batch C decks.**
5. **Batch D decks.**
6. **Batch E decks.**
7. **Batch F points, one commit each:** `content/b2/grammar/<point>.json` (explanation, 5 items, paragraphs at most 300 characters, `reviewed: false`) plus the `order.B2.points` entry; `noun` and the `DETERMINER_ITEMS` B2 bump per decision 6, with the expected count in the commit body. The echo script runs first. Order: konjunktiv2-past, konjunktiv1-indirect, passive-perfekt, zustandspassiv, passive-substitutes.
8. **Batch G points.** Order: concessive-connectors, consecutive-connectors, genitive-prepositions-b2, ohne-statt-zu, nominalisation.
9. **Batch H points.** Order: relative-with-preposition, relative-was-wo, partizip-attributes, adjectives-as-nouns, double-infinitive.
10. **Batch I points.** Order: modal-verbs-subjective, futur-ii, lassen, verbs-with-prepositions-b2, nouns-with-prepositions. Run `npm run verify` after the last.
11. **Language review (decision 11).** `docs/b2-review.md` from an Opus agent; one commit adds it; then one fix commit per theme (words, then each point), each recorded in Deviations. Skipped if you drop decision 11.
12. **User review, batches A to I** (decision 12). One flip commit per batch on your message; "Fix batch X after review" when you send corrections.
13. **Release B2 and final check (guard).** `levels.json`: `released` to `["A1","A2","B1","B2"]`, `order` kept. `npm run verify` exits 0; `npm run content-report` shows B2 all reviewed with its points and released; `npm run build` on the real `content/` is served (`npx sirv build --single 200.html`) for your smoke test of a B2 deck, a study session and a point. Record totals under "Final results" in Deviations.

## Tests touched by user-visible text

- `src/lib/content/seed.test.ts`: the order, paragraph-length and gap-first-capital tests run on B2 as it grows; the cue-echo test is widened in cycle 1; `DETERMINER_ITEMS` B2 is bumped per point commit.
- No test pins B2 words, decks or points. `report.test.ts` and `cli.test.ts` use fixtures or print one line per level; e2e uses `e2e/content` (A1 only).

## Deviations

