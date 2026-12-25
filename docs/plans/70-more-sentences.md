# Plan 70: More sentences per grammar point

## Problem

`docs/todo.md:24`: "More sentences per grammar point. Most have 5 or 6, shown in a fixed order, so learners may memorise answers instead of the rule. Content only."

What exists:

- A point shows `items[reps % items.length]` (`src/lib/grammar/points.ts:20`), so the order is the file order.
- 88 points hold 483 items (A1 100, A2 146, B1 127, B2 110). Bringing every point to at least 8 needs 224 new items (A1 45, A2 46, B1 67, B2 66).
- All four levels are released and glossed (`content/levels.json`). A released level may hold no unreviewed grammar item (`src/lib/content/validate.ts:163-182`), although the build already drops unreviewed items (`src/lib/content/reviewed.ts:8-11`).
- Lint runs on unfiltered content (`src/lib/content/load.ts:39-40`), so every word of a new sentence needs a definition as soon as it is added, reviewed or not.
- `seed.test.ts:61` pins the number of determiner gaps per level and requires `noun` on them.
- `seed.test.ts:94-106` requires items 2, 4 and 6 of five points to be built sentences. All five already have 8 or more items, so they gain none.

## Decisions

Answered by the user while drafting:

| Question | Answer | Why |
| --- | --- | --- |
| How many per point? | At least 8 | Enough that an answer is rarely remembered |
| How is new German reviewed? | Unreviewed items may wait in a released level | The build drops them, so nothing unchecked ships |
| Shuffle too? | No, content only | New sentences go at the end of each point |

Settled by me (override at approval):

- **Released point:** the point itself must still be reviewed, and it must keep at least one reviewed item, so no point can silently vanish from a build.
- **Item mix:** new items keep the types a point already uses (typed and choice). No new order items.
- **Writing rules** (cycle 2 records them in `docs/agents/content.md`):
  - A new item drills the point's rule with a different subject, noun or verb from its siblings. It copies no example from an explanation and no sentence from another point.
  - One defensible answer: the cue excludes other right answers, a typed item lists every valid variant in `accepted`, and a distractor is never also correct (for Konjunktiv I, neither Konjunktiv II nor the indicative is a safe distractor).
  - On B1 and B2 a typed answer is not the first word of its bracketed cue (`seed.test.ts:14-35`); where it would be, use a choice item.
  - A gap that starts a sentence has capitalised options (`src/lib/content/lint.ts:92-107`).
  - A determiner gap (relative pronouns included) names its `noun`. Where the usual mistake is not gender (`im`, `am`, `seine`, `ihr` and the like), it has none and its id joins `EXEMPT_FROM_NOUN`; it still raises the count.
  - `noun` is used only where the noun stands in the form `der`/`die`/`das` takes, because the note prints `<article> <word>` (`src/lib/grammar/gender-note.ts:18`): "die Kindern" would be wrong. Otherwise pick another noun, or gap article and noun together.
  - A new sentence uses words in senses their definitions already cover. A new glossary entry overrides the word lists at every level (`src/lib/glossary/dictionary.ts:54-57`), so widening a reviewed entry is its own visible change.
  - Item ids are `<point-id>-<word>`, ASCII, unique across the tree.
- **Glossary:** new entries are committed unreviewed, as the existing rule allows. They are flipped with the items that use them, or those words cannot be clicked in production.
- **Review pace** (user, at review): draft all the sentences without stopping. Each batch still gets its own language check before it is committed.
- **Rotation:** each time items of a point are reviewed, `reps % items.length` changes, so a learner may see a different sentence next than before. Nothing stored changes.
- **Out of scope:** shuffling, new grammar points, new explanations, changes to existing items.

## Cycles (one commit each, suite green at every commit)

1. **Drafts may wait.** `validate.test.ts`: a released point with one reviewed and one unreviewed item is accepted; change the test at `:128` (its point has one unreviewed item only) to expect the path `items` and the message that a released point needs a reviewed item. Guards: an unreviewed word is still rejected, and so is an unreviewed point (add that case, none pins it on its own); `reviewed.test.ts:35` already covers dropping the item. Change: `unreviewedIn` in `src/lib/content/validate.ts`. In the same commit, the rule in `docs/agents/content.md:16` and `README.md:65`.

2. **Writing rules** (no test). `docs/agents/content.md`: at least 8 items per point, and the writing rules above. Rewrite its existing determiner rule ("a new determiner item needs `noun` and a bumped count") to include the exemption and the noun-form limit.

3–16. **Content, about six points per commit:** A1 in three batches (16 points need items, 45 items), A2 in three (19 points, 46), B1 in four (23 points, 67), B2 in four (22 points, 66), taking points in `content/levels.json` order. Test (red): an `it.each` in `seed.test.ts` over the point ids done so far, each with at least 8 items; the last batch replaces the list with every grammar point. Guard, added in cycle 3 over the whole tree: no two items of a point give the same sentence, once the bracketed cue is stripped and the gap filled with `accepted[0]` (for an order item, the same `translation`). It passes today (checked over all 88 points while planning). Each commit appends its items as `reviewed: false`, with `noun` or an exemption, the new `DETERMINER_ITEMS` count and unreviewed glossary entries for new words; then a language check of the batch, `npm run format`, `npm test` and `npm run validate-content`.

17. **Docs** (no test). Remove item 7 from `docs/todo.md`. In `docs/manual-checks.md`, one check per level: read each new sentence, translation, answer and distractor; correct or replace a bad draft but do not delete it, or the 8-item test fails; flip `reviewed` for a whole point together with its glossary entries; find what is left by searching the point files and glossaries for `"reviewed": false` (`npm run content-report` gives only item totals per level). Learners see the new sentences only after this.

## Tests touched by user-visible text

None: no interface string changes. Existing tests that change: `src/lib/content/validate.test.ts:128` (cycle 1) and `src/lib/content/seed.test.ts:61` (the determiner counts, cycles 3–16).

## Deviations

- The language check ran once per level, covering all of a level's batches before they were committed, not once per batch (commits 34c0473 to 0d1f6cb). The replacement sentences it proposed were not put through a second check.
- A2 gaps for "am" and "im" were first committed with a noun note (391cd56, c97aa8d), against the writing rule. f9571d8 removes the notes and adds the ids to `EXEMPT_FROM_NOUN`, a commit of its own.
- a8efb93 and a1eda17 also collapse the multi-line `noun` objects of older items in four B1 point files onto one line. No data changes.
