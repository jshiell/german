# Plan 68: Word-order exercises

## Problem

`docs/todo.md:25`: "Word-order exercises. Build a sentence from shuffled words. Suits verb-second, `weil`/`dass` clauses, separable verbs and two-part connectors." The roadmap deferred them past v1 (`docs/plans/1-german-review-site.md:42`).

What exists:

- A grammar item is `typed` or `choice`, and both are one sentence with exactly one gap (`src/lib/content/schema.ts:88-143`).
- One component, `src/lib/grammar/GapExercise.svelte`, asks every item, so a new item type works in point practice, level practice and review with no route change.
- A point shows one item per review, `items[reps % length]` (`src/lib/grammar/points.ts`, `itemFor`).
- Marking returns a `MarkResult` from `markGap` (`src/lib/grammar/gap.ts:9-14`), so scheduling and feedback need nothing new.
- A wrong answer stays unsaved, with "I was right", only when `type === 'typed'` (`GapExercise.svelte:47`).
- Code that reads `item.sentence` or `item.noun` and will not type-check once an item has neither: `gap.ts:18`, `lint.ts:55` and `:97`, `gender-note.ts:4,15`, `GapExercise.svelte:105`; its final `{:else}` also passes the item to `choiceOptions` (`:119`), which takes only a choice item, `src/lib/content/seed.test.ts:77` (`item.noun`; the read at `:23` is already narrowed by the `typed` filter at `:20`).
- A1, A2, B1 and B2 are released and `glossed`, so every word of a new sentence needs a definition (`lint.ts:64-79`) and a released level may hold no unreviewed item (`validate.ts`, `unreviewedIn`).

Nothing stored or exported changes: a point is still scheduled under `point:<id>`, so neither version number moves.

## Decisions

Answered by the user while drafting:

| Question | Answer | Why |
| --- | --- | --- |
| Where do the exercises live? | Inside points, as a third item type `order` | Uses the point's schedule and pages; no storage change |
| How is a sentence built? | Tap a word to add it, tap it again to take it back, then Check | Works by touch and keyboard; no new library |
| Which points ship with it? | verb-second, weil, dass, separable verbs, two-part connectors; 3 sentences each | The ones the todo names |
| An order that is not listed? | Each item lists every accepted order; a wrong answer also offers "I was right" | The list cannot be complete for certain |
| What is one tile? | Mostly one word; words that only move together may share a tile ("in Berlin") | Fewer taps, less ambiguity |
| Tile capitals? | Lower-case unless German always capitalises; the built sentence's first letter is capitalised | A capital would give away the first word |
| Where do the new items go in a point? | Positions 2, 4 and 6 | Met early; a part-way learner may repeat or skip one sentence once |

Settled by me (override at approval):

- **Prompt:** the English translation shows before answering. Without it many orders would be possible.
- **Shuffle:** `tiles` is authored already scrambled and shown in that order. No randomness, as with choice options.
- **Marking:** the tiles joined with spaces, compared with each accepted sentence ignoring case and punctuation. Right is Good, wrong is Again. No "accepted with note". Both sides are NFC-normalised, as other marking is.
- **Wrong answer:** feedback reads "Wrong. You built … Expected …." in plain text, so the learner can judge "I was right". No character diff: it is noise for reordered words.
- **Accepted orders:** every natural fronting of a whole tile that fits the translation. Stilted ones are left to "I was right".
- **Class name:** `.order-words`, as `.tiles` already styles the grammar point list (`src/app.css:79-99`). An empty "Your sentence" group keeps one tile's height, so the page does not jump.
- **Punctuation:** tiles hold none; `accepted` holds the full written sentences.
- **Check button:** disabled until every tile is used, since every accepted order uses them all.
- **Focus:** adding a word moves focus to the word now in its place (the last one if none), then to Check when none are left. Taking one back focuses it in the word list. Nothing is focused when the exercise appears, as with choice options.
- **Names:** the two button groups are "Your sentence" and "Words". Check carries `aria-describedby` pointing at the sentence built. No new live region. What screen readers announce is an unverified assumption.
- **Tiles are not looked up:** they are buttons that move the word, so they show no definition. The answered sentence is clickable as usual.
- **e2e fixture:** a new point `e2e-order` at level B1. B1 has no e2e content, so no existing count or rotation changes (B2 stays empty for `e2e/level.spec.ts`).
- **Positions:** each point's three rows in the table below are positions 2, 4 and 6 in that order.
- **Near-repeats:** the sentence at position 2 copies nothing on screen just before it. Milder echoes of other items and explanations stay.
- **Rejected, a validation rule for tile capitals:** it would catch only words that move away from the start in some accepted order, and the user reviews all 15 sentences.
- **Content review:** the 15 sentences are in the table below. Approving them is the review; they are committed `reviewed: true`. This avoids un-releasing three levels while drafts wait.

## Sentences

| Item id | Translation (prompt) | Tiles (as shown) | Accepted |
| --- | --- | --- | --- |
| verb-second-order-fussball | Today we are playing football. | Fußball · wir · heute · spielen | Heute spielen wir Fußball. / Wir spielen heute Fußball. / Fußball spielen wir heute. |
| verb-second-order-buch | In the evening she reads a book. | sie · am Abend · ein Buch · liest | Am Abend liest sie ein Buch. / Sie liest am Abend ein Buch. / Ein Buch liest sie am Abend. |
| verb-second-order-berlin | Tomorrow I am going to Berlin. | nach Berlin · fahre · morgen · ich | Morgen fahre ich nach Berlin. / Ich fahre morgen nach Berlin. / Nach Berlin fahre ich morgen. |
| separable-verbs-order-aufstehen | We are getting up late today. | spät · wir · auf · stehen · heute | Wir stehen heute spät auf. / Heute stehen wir spät auf. |
| separable-verbs-order-anrufen | He is calling his mother this evening. | an · seine Mutter · er · ruft · heute Abend | Er ruft heute Abend seine Mutter an. / Heute Abend ruft er seine Mutter an. / Er ruft seine Mutter heute Abend an. / Seine Mutter ruft er heute Abend an. |
| separable-verbs-order-ankommen | The train arrives at nine o'clock. | um neun Uhr · an · der Zug · kommt | Der Zug kommt um neun Uhr an. / Um neun Uhr kommt der Zug an. |
| weil-clauses-order-krank | He is not working because he is ill. | krank · er · nicht · ist · weil · arbeitet · er | Er arbeitet nicht, weil er krank ist. / Weil er krank ist, arbeitet er nicht. |
| weil-clauses-order-lernen | He is learning German because he lives in Berlin. | in Berlin · weil · Deutsch · er · wohnt · lernt · er | Er lernt Deutsch, weil er in Berlin wohnt. / Weil er in Berlin wohnt, lernt er Deutsch. / Deutsch lernt er, weil er in Berlin wohnt. |
| weil-clauses-order-arbeiten | We are not coming because we have to work. | wir · arbeiten · kommen · weil · müssen · wir · nicht | Wir kommen nicht, weil wir arbeiten müssen. / Weil wir arbeiten müssen, kommen wir nicht. |
| dass-clauses-order-krank | I think that he is ill. | krank · er · ich · ist · dass · glaube | Ich glaube, dass er krank ist. / Dass er krank ist, glaube ich. |
| dass-clauses-order-zeit | She says that she has no time. | Zeit · sie · dass · hat · sagt · keine · sie | Sie sagt, dass sie keine Zeit hat. / Dass sie keine Zeit hat, sagt sie. |
| dass-clauses-order-zug | I know that the train is arriving later. | später · dass · der Zug · weiß · ankommt · ich | Ich weiß, dass der Zug später ankommt. / Dass der Zug später ankommt, weiß ich. |
| two-part-connectors-order-weder | I drink neither coffee nor tea. | Tee · ich · noch · trinke · weder · Kaffee | Ich trinke weder Kaffee noch Tee. / Ich trinke weder Tee noch Kaffee. / Weder Kaffee noch Tee trinke ich. / Weder Tee noch Kaffee trinke ich. / Weder trinke ich Kaffee noch Tee. / Weder trinke ich Tee noch Kaffee. |
| two-part-connectors-order-nicht-nur | She speaks not only German but also English. | auch · Englisch · spricht · nicht nur · sie · sondern · Deutsch | Sie spricht nicht nur Deutsch, sondern auch Englisch. / Nicht nur Deutsch spricht sie, sondern auch Englisch. / Nicht nur Deutsch, sondern auch Englisch spricht sie. |
| two-part-connectors-order-je | The more I learn, the more I know. | ich · desto · mehr · lerne · je · mehr · ich · weiß | Je mehr ich lerne, desto mehr weiß ich. |

## Cycles (one commit each, suite green at every commit)

A rejection test asserts the issue's `path`, because an `order` item is already rejected today for its unknown `type`.

1. **Buildable sentences.** Test `src/lib/grammar/order.test.ts`: `normaliseOrder` ignores case, `.,;:!?`, extra spaces and NFC/NFD differences; `canBuild(sentence, tiles)` is true only when the sentence's words split into the tiles, each used exactly once (grouped tiles stay together, duplicate tiles count separately, a spare or missing tile fails). Change: new `src/lib/grammar/order.ts`, backtracking over the words. It imports nothing from `schema.ts`, which will import it.

2. **The `order` item type.** Tests in `validate.test.ts` (an order item is accepted) and `lint.test.ts` (a glossed level reports an undefined word of an accepted sentence; an order item raises no sentence-start error). Change: split `itemFields` into common and gap fields and add the strict variant in `schema.ts`, with at least two tiles; `fillGap` returns the answer for an order item; `lint.ts` skips `sentence` and the start-of-sentence rule for it; `genderNote` returns null for it; `GapExercise.svelte` narrows where it reads `sentence` and gives `choiceOptions` only a choice item; `seed.test.ts` drops order items before reading `noun`. Guard: `sentence` and `noun` are rejected on an order item. `npm run check` must pass. Files: `schema.ts`, `gap.ts`, `lint.ts`, `gender-note.ts`, `GapExercise.svelte`, `seed.test.ts`.

3. **Unbuildable sentences.** `validate.test.ts`: an accepted sentence the tiles cannot build is reported at `items.0.accepted.N`. File: `schema.ts`, using `canBuild`.

4. **Tiles already in order.** `validate.test.ts`: tiles listed in an accepted order are reported at `items.0.tiles`. File: `schema.ts`.

5. **Tiles without punctuation.** `validate.test.ts`: a tile with punctuation is reported at `items.0.tiles.N`. File: `schema.ts`.

6. **Marking.** `gap.test.ts`, red: an answer that differs from an accepted order only in case and punctuation is correct, with `expected` the matched sentence. Guards: an exact accepted order is correct; a wrong order is wrong with `expected` the first. Change: an order branch in `markGap` using `normaliseOrder`. File: `gap.ts`.

7. **Build and check.** Fixture `e2e/content/b1/grammar/e2e-order.json` (reviewed), listed under `B1.points` in `e2e/content/levels.json`, with two items: "Today I am reading a book." (tiles `ein Buch`, `ich`, `heute`, `lese`; the three V2 orders) and "I read and I sleep." (tiles `schlafe`, `ich`, `und`, `lese`, `ich`; "Ich lese und ich schlafe."), which repeats a tile. Test in new `e2e/word-order.spec.ts`: the prompt shows the translation; Check is disabled; tapping words moves them to "Your sentence", the first capitalised; a double-click on Check gives "Correct", the accepted sentence in `filled`, and saves one review; after Next the second item has all its words in "Words", both "ich" included, and Check disabled. Change: new `src/lib/grammar/OrderAnswer.svelte` (props `tiles`, `describedby`, `onsubmit`; picks held and keyed by tile index; recreated for each question because it sits in the `{#if}` branch feedback replaces); `GapExercise.svelte` renders the translation prompt (`data-testid="order-prompt"`) and `OrderAnswer` for order items; `.order-words` styles in `src/app.css`.

8. **Take a word back.** e2e: tapping a word in "Your sentence" returns it to "Words" and disables Check. File: `OrderAnswer.svelte`.

9. **Keyboard.** e2e in `keyboard.spec.ts`: a sentence is built, corrected and checked with Tab, Shift+Tab and Enter only (DOM order: prompt, "Your sentence", "Words", Check), with focus as in Decisions and Check's `toHaveAccessibleDescription` the built sentence, then Next is focused. Change: move focus after `tick()` and set `aria-describedby` in `OrderAnswer.svelte`.

10. **What you built.** e2e: a wrong order shows "Wrong. You built Heute ich lese ein Buch. Expected Heute lese ich ein Buch." Change: `Feedback.svelte` takes an optional `built` flag for that wording; `GapExercise.svelte` sets it for order items; `OrderAnswer` submits the sentence as shown, with its capital. Files: `Feedback.svelte`, `GapExercise.svelte`, `OrderAnswer.svelte`.

11. **"I was right".** e2e: a wrong order saves nothing and offers "I was right", which saves Good. Change: the unsaved condition in `GapExercise.svelte` becomes `answered.type !== 'choice'`; update its comment.

12. **Guards: accessibility and layout.** A row for `/grammar/e2e-order/practice` in `e2e/pages.ts` (axe and page layout for the unanswered state). `a11y.spec.ts`: the half-built and wrong-answer states, light and dark. `layout.spec.ts`: tiles are tap targets, the prompt is large, nothing leaves the viewport at 320px. Fix only what these fail on.

13–17. **Content, one point each** (verb-second, separable verbs, weil, dass, two-part connectors). Test: an `it.each` in `seed.test.ts` over the point ids done so far: items 2, 4 and 6 of the point are `order`. Each commit adds its id to the list and its three items to `content/<level>/grammar/<point>.json`, from the Sentences table. `npm run validate-content` must pass.

18. **Docs** (no test). `README.md:3,35` and the first line of `AGENTS.md` mention word order; `docs/agents/study.md` (unsaved wrong answers include word order; line 14, Tab after Next, covers it too if a browser run shows the same), `content.md` (the `order` item and tile rules) and `ui.md` (lines 38 and 40: what carries `aria-describedby` and what auto-focuses nothing; the group names and focus moves); remove item 5 and the "Suggested order" line (`docs/todo.md:21`); add to `docs/manual-checks.md`: on a phone, build and correct a long sentence one-handed; tiles are easy to hit and the page does not jump as words move.

## Tests touched by user-visible text

None change what they expect. New strings are "Your sentence", "Words" and "Wrong. You built …". "Check", "Next" and "I was right" are reused on a new item type, and the specs that pin them and the existing feedback texts (`e2e/grammar.spec.ts`, `keyboard.spec.ts`, `a11y.spec.ts`) use `e2e-haben` and `e2e-sein`, which do not change. `seed.test.ts` gets a type narrowing (cycle 2) and new cases (cycles 13–17).

## Deviations

- `f7cd5bc`: `src/lib/content/vite-plugin.test.ts` counts the grammar points of the e2e content tree, so the new `e2e-order` fixture raises its count from 2 to 3. "Tests touched" did not list it.
- `e556443`: `docs/manual-checks.md` also gets a screen reader check, beyond the phone check of cycle 18, because what a screen reader announces is an unverified assumption.
