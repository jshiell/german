# Plan 18: A1 review corrections

Resolves sections 1 to 3 of `docs/a1-review.md` (language review of `content/a1/` at `b3d07e9`), with the plan reviewer's findings folded in. Content plus two seed tests. Implemented on branch `17-complete-a1-content`, after plan 17 cycle 7 and before its cycle 8 (the user's batch review), so the user reviews corrected text.

## Problem

- `docs/a1-review.md` lists real errors, unnatural sentences, weak glosses and thin explanations in the 25 unreviewed decks and 12 unreviewed points drafted by plan 17, plus two reviewed points (`sein-present`, `regular-verbs-present`) whose explanations are thin.
- Gap-first items show a lower-case sentence start. `GrammarPractice.svelte:177` (`src/lib/grammar/`) fills `result.expected` into the sentence. `mark` returns the first accepted answer when the answer is wrong, but the matched variant when it is correct (`mark.ts:53-59`), so a second lower-case variant still renders lower case for a learner who types it. A choice item shows `[accepted[0], ...distractors]` as written (`options.ts`). Only 10 items in the tree start with `___`: the 5 in `definite-articles` and the 5 in `w-questions` (reviewer read all 15 point files).
- `negation-arbeite` is `Ich arbeite ___ heute. (not)`, which gives "Ich arbeite nicht heute".
- The five language words (`countries.json`: `englisch`, `deutsch-sprache`, `franzoesisch`, `spanisch`, `italienisch`) are `pos: "noun"`, `article: "das"`, so `genderPrompts` (`gender.ts:16`, needs `pos === 'noun' && article`) puts them in the gender drill. The schema demands an article only for `pos === 'noun'` (`schema.ts:23-26`), so `other` with no article is valid and leaves the drill.
- `accusative.json` explanation says "Only masculine nouns change", which is wrong: the masculine articles change, the nouns do not.
- `prepositions-place-in` is `Ich wohne ___ Berlin. (in)`: the cue is the answer, so the item tests nothing (reviewer finding, not in the review).
- `fahrer` example "The driver is waiting at the bus." reads oddly (reviewer finding).
- Review section 4 lists Schiff and Pilot as missing, but `transport.json` has `schiff` and `jobs.json` has `pilot` (reviewer finding).
- Nothing renders `word.example` or `word.plural` (grep of `src`), so review section 4 item 1 holds. It is out of scope.
- Tests that pin these strings: none. `validate.test.ts`, `queue.test.ts` and the other grep hits use synthetic fixtures; `virtual-content.test.ts` asserts only `sein-present` and `food`; `e2e/content` is a separate fixture. The only test of the real tree is `seed.test.ts`. No new gloss collides within its deck.
- Unverified: the German and English judgements are the review author's and the reviewer's, not independently verified. The user reviews them in plan 17 cycle 8.

## Decisions

1. **Lives on branch `17-complete-a1-content`** (user's answer). Its commits come before plan 17 cycle 8.
2. **Scope is review sections 1 to 3** (user's answer). Section 4 is recorded as follow-ups, not built: (a) a content plan for the missing core words, numbers 0 and 21 to 100, time words, verb example variety and feminine job forms, which relaxes plan 17 decision 9; it must re-check the review's word list against the tree first (Schiff and Pilot already exist); (b) a UI plan showing `example` and `plural` on the card back.
3. **The two reviewed points are edited** (user's answer: this plan's approval is the sign-off). Only the `explanation` text changes. Items and `reviewed` flags stay.
4. **I do not flip `reviewed`** (user's answer). Plan 17 cycle 8 does it, per batch, on the user's message.
5. **Capital rule, content only** (user's answer, reviewer finding 1): when a sentence starts with `___`, every accepted variant and every choice distractor starts with a capital. Typed lists become a single capital variant (`['Der']`). A learner who types lower case is accepted with a case note and graded Good; the feedback sentence always shows the capital. Pinned by a seed test.
6. **Language words become `pos: "other"`, no article** (as for the countries). Examples unchanged.
7. **New `prepositions-place` item** `prepositions-place-dem`: `Die Katze sitzt auf ___ Tisch. (the)`, choice, accepted `["dem"]`, distractors `["der", "den", "das"]`. It is appended last and gets its own cycle, because it changes the item count and rotation (`reps % 6`); A1 is unreleased, so no stored progress is at risk. Totals become 300 words, 15 points, 76 items. The new id is not reused.
8. **`prepositions-place-in` is replaced** by `prepositions-place-hinter`: `Der Garten ist ___ dem Haus. (behind)`, typed, accepted `["hinter"]`. The id changes because the item changes; unreviewed drafts have not shipped (plan 17 assumption). `in` stays in the explanation and is practised by the new `im` wording there.
9. **Tests.** Cycles 1 and 2 have a seed test because they pin rules that would otherwise regress (answer case, and the gender drill's noun list). The other cycles are wording fixes that cannot fail a meaningful test; they are gated by `npm test`, `validate-content` and lint, and flagged as content, as in plan 17.
10. **Style:** glosses with two senses use ` / ` (house style), so `cupboard / wardrobe`. Examples use the lemma (plan 17 decision 9), so `hand` gets the singular.
11. **`hausaufgabe` is flagged for the user's cycle 8 review.** The review's "homework" gloss with the singular example is the review's call; everyday German often says `Hausaufgaben`. I apply it as written and list the question under Deviations for the user to settle.
12. **Each cycle runs `npm test`, `npm run lint` and `npm run validate-content` before its commit; run `npm run format` after each content edit.** The last cycle runs `npm run verify`.

## Cycles (one commit each, suite green at every commit)

1. **Capital rule.** Failing test in `seed.test.ts`: for every A1 grammar item whose sentence starts with `___`, every accepted variant and every distractor matches `/^\p{Lu}/u`. Red today for `definite-articles` and `w-questions`. Change: capitalise those 10 items (choice: accepted and distractors; typed: single capital variant). Files: `seed.test.ts`, `definite-articles.json`, `w-questions.json`.
2. **Language words are not nouns.** Failing test in `seed.test.ts`: the five ids have `pos: "other"` and no `article` (it changes which cards the gender drill uses). Change: edit `countries.json`. Files: `seed.test.ts`, `countries.json`.
3. **Sentence fixes (content).**
   - `negation-arbeite`: `Ich arbeite heute ___. (not)`.
   - `modal-moechten-du`: `Du ___ einen Tee. (möchten)`.
   - `prepositions-place-in` → `prepositions-place-hinter` (decision 8).
   - `husten`: Ich habe Husten. / I have a cough.
   - `hand`: Meine Hand ist kalt. / My hand is cold.
   - `arm`: Mein Arm tut weh. / My arm hurts. (Five of the 12 body examples then use "tut weh"; the user may vary them at review.)
   - `getraenk`: Möchten Sie ein Getränk? / Would you like a drink?
   - `fahrer`: Der Fahrer wartet am Bus. / The driver is waiting by the bus.
   Files: `negation.json`, `modal-moechten.json`, `prepositions-place.json`, `health.json`, `body.json`, `restaurant.json`, `jobs.json`.
4. **Glosses and their examples (content).**
   - `muetze`: woolly hat; example The woolly hat is blue.
   - `tuete`: carrier bag; example I need a carrier bag.
   - `hoeren`: to hear / to listen to.
   - `rennen`: to run fast; example The children run to the bus.
   - `hausaufgabe`: homework; example Ich mache meine Hausaufgabe. / I am doing my homework.
   - `schrank`: cupboard / wardrobe.
   - `bauch`: stomach.
   - `haltestelle`: stop (bus, tram); example The bus stop is here.
   - `pullover`: jumper; example The jumper is grey.
   Files: `clothes.json`, `shopping.json`, `verbs.json`, `movement.json`, `school.json`, `furniture.json`, `body.json`, `transport.json`.
5. **Example translations (content).** `neunzehn` The bus comes at 7 p.m. (19:00). `gewitter` There will be a thunderstorm this evening. `medikament` I need some medicine. `krankenhaus` My mother is in hospital. `polizist` The police officer is standing by the road. `juni` In June we are on holiday. Files: `teens.json`, `weather.json`, `health.json`, `jobs.json`, `months.json`.
6. **Explanations of the unreviewed points (content).**
   - `accusative`: only the masculine articles change (der → den, ein → einen, kein → keinen), not the nouns.
   - `stem-changing-verbs`: add sehen (du siehst, er sieht), and say ihr and plural sie/Sie stay regular.
   - `possessives`: add euer, Ihr (formal your) and ihr (their), and accusative meinen Bruder.
   - `plural-nouns`: add -e (Tische), -n (Lampen), -s (Autos) and no change (Lehrer).
   - `prepositions-place`: dative articles (der/das → dem, die → der), and im (in dem) and am (an dem). No item change.
   Files: `accusative.json`, `stem-changing-verbs.json`, `possessives.json`, `plural-nouns.json`, `prepositions-place.json`.
7. **New `prepositions-place-dem` item (content).** Decision 7. Files: `prepositions-place.json`.
8. **Explanations of the reviewed points (content).** `sein-present`: explain du (one friend), ihr (several people) and formal Sie (always capital, one or more people, same form as plural sie). `regular-verbs-present`: state the rules, with examples. Stems ending in -t or -d add -e- (du arbeitest, er arbeitet, ihr arbeitet). Stems ending in -s, -ß or -z add only -t in the du form (du heißt, du tanzt). Items untouched. Files: `sein-present.json`, `regular-verbs-present.json`. Finish with `npm run verify` and `npm run content-report`.

## Tests touched by user-visible text

- New: two tests in `seed.test.ts` (cycles 1 and 2).
- None other. No existing unit or e2e test pins the changed strings (grepped `src`, `e2e`, `scripts` for the ids and words above). `validate.test.ts` and `queue.test.ts` hits are synthetic fixtures; `virtual-content.test.ts` pins only `sein-present` and `food`.

## Deviations

- Cycle 1 (`Capitalise gap-first answer options`, 0d96483): the new test did not type-check (`distractors` exists only on choice items), which `npm test` does not catch; the full gate found it after cycle 8. Fixed in the commit `Type the capital-rule test`, which also adds this note.
- Cycle 3: the `prepositions-place-in` item's `translation` changed with its sentence, and so did the `modal-moechten-du` translation. Both are implied by the plan.
- Open for the user at the plan 17 cycle 8 review: `hausaufgabe` (singular example vs the usual plural `Hausaufgaben`), and five of 12 body examples now read "tut weh".
- Final results: `npm run verify` passes (GATE OK, 187 e2e, 353 unit); `content-report`: A1 words 40/300 reviewed, 15 points, items 15/76 reviewed, not released. Superseded by plan 17 cycle 9: all reviewed and released.

