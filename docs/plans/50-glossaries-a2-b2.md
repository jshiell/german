# Plan 50: Glossaries for A2, B1 and B2

Branch `50-glossaries-a2-b2`.

## Problem

"Plan the remaining glossary levels": plan 49 added click-to-define and the A1 glossary, and left A2–B2 as content plans, each adding its level to the coverage check (plan 49, decision 3).

- Under `content/`, only `content/a1/glossary.json` exists (215 entries, all `reviewed: false`), and `content/levels.json` has `"glossed": ["A1"]`. An A2–B2 word with no word-list match and no A1 entry is plain text.
- Forms with no definition, counted on 2026-12-22 by running `lintContent` one level at a time over `content/` and dropping forms an earlier level already counted: A2 251, B1 416, B2 934. About 1,600 entries, not counting entries that will override a wrong word-list sense.
- The coverage rule (`src/lib/content/lint.ts`, `undefinedWordErrors`) finds only forms with no definition. A form that matches a word list with the wrong sense passes it, as `weiß` and `zu` did at A1; B2 has `Daten` shown as `Datum`, "date (calendar)".
- A glossary entry wins over the word lists at every level and in any case (`src/lib/glossary/dictionary.ts`, `lookup`), so a new entry also changes what lower levels show, and a lower-case entry hides a capitalised noun. At A1 this already happens: the card `Reise` shows the verb-first entry `reise`, and the verb `laden` shows `der Laden`.
- A form may appear in one glossary only (`src/lib/content/validate.ts`).
- `src/lib/content/seed.test.ts:8` loads `content/` with lint on, so `npm test` enforces coverage as well as `npm run validate-content`.
- The build drops unreviewed entries (`src/lib/content/reviewed.ts`).
- No code change is needed: the schema, validator, lint and component already handle any level.

## Decisions

1. **A2, B1 and B2 in one plan** (user), one level at a time.
2. **Language review covers every clickable word** of the level's sentences (user): new entries, word-list matches and earlier glossary entries, one verdict per worklist row.
3. **All new entries are `reviewed: false`** (user), flipped only on the user's message.
4. **A form lives in the lowest level that needs it.** A later level that needs another sense edits that entry. A changed entry is `reviewed: false` again, and is named in Deviations if the user had reviewed it.
5. **A wrong word-list sense is fixed by a glossary entry**, not by changing the word's `gloss`: word lists are reviewed content.
6. **Production lags the fixes.** Until an entry is reviewed, the build drops it and shows the word list instead, wrong sense or leak included; an entry put back to `reviewed: false` also leaves production. Each fix cycle records in Deviations the leaks that wait for the user's flip.
7. **The content rules in `docs/agents/content.md` apply unchanged**, including every sense a learner is likely to meet. Rare noun senses are left out, as at A1.
8. **Entry shapes:**
   - `article` and `base` only when the form is solely a noun's nominative singular, or a plural-only noun.
   - A form that is a noun and something else has no `article`; `base` names both (`laden; also der Laden`, `die Reise; also reisen, ich form`), the commoner use first, and `meaning` follows the same order.
   - An entry that hides a word-list word keeps every sense of it that still applies and names the noun with its article in `base`.
   - Other forms carry a note in `base` and no `article`: `das Kind, plural`; `gehen, past, er form`; `sein, reported speech, er form`; `haben, would form, ich`; `kochen, past participle`; `schnell, comparative`; `ankommen, separated part`.
9. **`Reise` stays a combined line.** Showing `die Reise: journey` on the card alone would need one form to have two entries, a code change outside this plan.
10. **Agents do the bulk work:** `model: "sonnet"` drafts, `model: "opus"` with web search reviews. Work is split between agents by word form, never by file, and each agent gets every sentence of its forms at all four levels. The session checks, formats and commits.
11. **The checks are throwaway scripts** in the scratchpad, not committed tests: they report harmless matches that would need an allowlist.
12. **Coverage is added level by level** through `glossed`, set in the last draft batch of a level, so no commit fails on an unfinished level.
13. **Bundle size is measured and reported** (user), with no limit set here.

## Throwaway checks

Written before cycle 1 and run on A1 first as a baseline; the hidden-word check must list `reise`.

- **Worklist:** the texts `lint.ts` collects (`deckTexts`, `pointTexts`), split with `splitWords` and looked up. One row per written form (capital and lower-case apart): glossary or word list, the lines before and after the answer, and the sentences at all levels.
- **Leak:** gap items whose pre-answer lines contain an accepted answer as a whole word. Run over all content and over `selectReviewed(content)`.
- **Shape:** meanings containing a grammatical label (plural, singular, masculine, feminine, neuter, past, participle, command, "with to be", "with to have") or a German article.
- **Hidden words:** glossary forms that hide a word-list lemma or plural.

Draft and fix cycles run the leak, shape and hidden-word checks, read each hit by hand, then `npm run format`.

## Cycles (one commit each, suite green at every commit)

All are content or documents. The red check of a draft cycle is the list of missing words from `lintContent` for the level: it shrinks with each batch and is empty when `glossed` gains the level.

1. **A2 draft.** `content/a2/glossary.json` (about 250 entries) and `A2` in `glossed`. Files: that file, `content/levels.json`.
2. **A2 language review.** `docs/a2-glossary-review.md`: the findings and the row counts, after checking that every worklist row got a verdict. The reviewer also reads the pre-answer lines of each gap sentence for hints (such as the auxiliary given away by a participle). Files: that document.
3. **A2 fixes.** Apply the findings; fix the `reise` and `laden` entries; re-read each changed form's sentences at every level. Record the bundle size (below) and the projected total in Deviations. Add the recurring findings to the drafting brief. Files: the glossaries named in the review.
4. **B1 draft, batch 1** (about 210 entries). Files: `content/b1/glossary.json`.
5. **B1 draft, batch 2** and `B1` in `glossed`. Files: that file, `content/levels.json`.
6. **B1 language review.** As cycle 2. Files: `docs/b1-glossary-review.md`.
7. **B1 fixes.** As cycle 3, without the `reise`, `laden` and bundle steps. Files: the glossaries named in the review.
8. **B2 draft, batch 1** (about 230 entries). Files: `content/b2/glossary.json`.
9. **B2 draft, batch 2.** Same file.
10. **B2 draft, batch 3.** Same file.
11. **B2 draft, batch 4** and `B2` in `glossed`. Files: that file, `content/levels.json`.
12. **B2 language review.** As cycle 2, split by form between agents. Files: `docs/b2-glossary-review.md`.
13. **B2 fixes.** As cycle 7, then record the bundle size in Deviations. Files: the glossaries named in the review.

**Bundle size:** build with `CONTENT_DIR` set to a scratch copy of `content/` with every entry marked reviewed (it overwrites `build/`), and record the content chunk's minified and gzip size. Plan 48 recorded 480 kB and 131 kB.

**After the cycles:** you read the glossaries in the dev server and send corrections; I flip `reviewed` only on your message, per level or all at once, before or after the merge as you choose.

## Tests touched by user-visible text

None. More German words become buttons; no visible text outside the definition line changes. The browser tests run over their own fixture content (`e2e/content`), which this plan does not touch.

## Deviations

- Cycle 3 (`e0919d2`): fixes that only B1 or B2 sentences needed (among them `danach`, `denken`, `kommen`) went into the A2 glossary, against decision 4, as the B1 and B2 files did not exist yet.
- Cycle 3 (`e0919d2`): usage notes the review did not flag were also removed from `gibt`, `geht`, `kauft` and `fern`, and a second pass over the changed forms added senses to `auf`, `an`, `sein` and `tut`.
- Cycle 3 (`e0919d2`): with every A1 and A2 entry marked reviewed, the content chunk is 524 kB minified and 141 kB gzip (plan 48: 480 and 131). Projected with B1 and B2: about 640 kB and 170 kB.
- Cycle 3 (`e0919d2`): until the entries are reviewed, production shows the word-list senses the review found wrong. The only leak left in the reviewed-only build is English "will" against the German answer `will`, which is harmless.
- Cycle 7 (`7bd06de`): three B1 findings (`denn`, `falls`, `nachdem`) were dropped before the review document was written, so it lists them under "Seen and left" and not in its count: they only removed "(verb last)"-style notes from reviewed word-list glosses, which give no answer away. A second pass added "on" to `zu`.
- Cycle 13 (`5485646`): two B2 findings that only removed "(verb last)" from word-list glosses were not applied: `indem` was dropped before the review document was written, `weil` is listed in it. A second pass added senses to `zum`.
- Cycle 13 (`5485646`): with all 1,925 entries marked reviewed, the content chunk is 659 kB minified and 174 kB gzip (plan 48: 480 and 131).
- Cycle 13 (`5485646`): until the entries are reviewed, production shows the word-list senses the reviews found wrong. The only leak left in the reviewed-only build is English "will" against the German answer `will`, which is harmless.
- Cycles 2, 6 and 12 (`2d1f947`, `1966bbf`, `7f32b5e`): the reviews did not search the web, against decision 10: the review brief made it optional.
- Cycle 7 (`7bd06de`): `noch` gained "nor", which the A2 review had left out as a hint: it now shows before the answer "Weder" in one B1 gap. The B1 sentences need the sense.
- Cycle 7 (`7bd06de`): as after cycle 3, production shows the word-list senses the review found wrong until the entries are reviewed.
