# To do

## Architecture review

From a review of the code at `191a2e6` on 2026-12-23. The structure is sound; no restructuring is needed. None of these is planned or approved yet.

Suggested order: R1 to R4 as one plan, with a failing test for each, then R5 to R8 as a second. Do R1 before any new exercise type, or each new one copies the bug.

### Fix first

Reproduced in a browser or measured, except where marked.

- **R1. A double-click saves two reviews.** A double-click on "Good" wrote two log entries for one card, and submitting a grammar answer twice did the same. A new card needs two Goods to leave a session, so one double-click finishes it. `study-session.svelte.ts` guards "Study more" against repeats, but grading lives in the pages, which have no guard. Move "save, then work out the next session" into the study session, behind one busy flag that also covers Suspend. The pages then no longer need the raw store, the scheduler or a writable `session`.
- **R2. The home page slows down as progress grows.** With 600 B1 cards learned and today's session finished, `studyCounts` took about 1.7 s in Node on synthetic data, and 0.12 s with the time zone passed in. `dayKey` looks up the device's time zone on every call, and `studyCounts` recounts today's new items for every deck. Look up the zone once per calculation and count new items once. Do not cache the zone for good: days follow the device when it travels.
- **R3. Settings hides failed saves.** With storage writes failing, choosing a level showed it as selected with no error, and a failed import showed nothing. Export has the same missing error handling (not tested), and it is the only backup. Catch and show errors in all three handlers.
- **R4. Jumping through browser history mixes up exercises.** Going back several entries, from one point's practice to another's, showed the first point's title over the second's sentence. Kit reuses the page, but the session is built only once. Wrap the page in `{#key}` on the point id. The deck, deck study and gender drill pages follow the same pattern, so they probably need it too (not tested).

### Then strengthen the design

- **R5. Recover from a lost database connection.** Once the connection closes, every page shows "Progress storage is unavailable" until a reload, because `progress/browser.ts` keeps the dead connection. Drop it when it closes, so that the next call reopens it.
- **R6. Share the page-loading code.** Seven files repeat the same error formatting, and three pages repeat "load the level, or ask for one". One small helper and one "needs a level" component would cover them.
- **R7. Let tools enforce the written rules.** ESLint could block importing `load.ts` in app code, and `Date.now()` outside `clock.ts`. The validator could reject a grammar point with id `practice`, a known gap in `docs/agents/study.md`.
- **R8. Prepare for the first export format change.** `parseExport` defaults to no migrations and Settings passes none, so a version bump without wiring them in would reject every old backup. Add one shared migration list, and a test that every older version has a step.
- **R9. Small tidy-ups.** `grammar/gap.ts` imports its grading rule from flashcards: move it to shared code. `Level` is defined twice. The der/die/das list is defined in several places.

### Leave alone

- `ProgressStore` as one interface: one implementation, and no test or caller needs a narrower type (plan 52)
- `Clock` injection and `day.ts` as the only owner of day arithmetic
- The `store.contract.ts` shared contract tests
- `virtual:content` with build-time reviewed filtering
- The e2e fixture content tree
- The single global stylesheet
- `docs/plans/`: the plan lookup and numbering rule, the `## Deviations` sections the audit reads, and the roadmap link in AGENTS.md all depend on the current layout

## Content fixes

Left over from the B2 content review and glossary web checks, now removed. Content only; all B2 except C4. None of these is planned or approved yet.

- **C1. A wrong option makes a real sentence.** In `sodass-indem-falls-schnee`, the distractor `Obwohl` is grammatical. Replace it with `Damit`.
- **C2. _dank_ is tested but not explained.** Add "Dank gives a welcome cause." to the `genitive-prepositions-b2` explanation.
- **C3. _das, was_ is missing.** Add _das_ to the `relative-was-wo` explanation, after _nichts_.
- **C4. `schneide` glossary entry.** Name _kleinschneiden_ in `base` ("schneiden, command form; also ich form, and separated part of kleinschneiden") and make the meaning "cut, slice; chop up". The entry is in the A2 glossary.
- **C5. `allgäu` glossary entry has no article.** Add `base` "Allgäu" and `article` "das".
- **C6. `fc` glossary entry has no article.** Add `base` "FC" and `article` "der".

## Feature suggestions

From a read of the app code, the roadmap and the content structure on 2026-12-23. The app was not run and the German was not re-reviewed. None of these is planned or approved yet.

Suggested order: 1, then 4 and 2, because they improve every session and need no new content. Then 5, as the first new exercise type.

### Study flow

1. **Review everything due, across decks and levels.** Home links to one deck at a time, and queues cover only the current level, so a learner who moves from A2 to B1 stops seeing their due A2 cards. One "Review due" session would fix both.
2. **"I already know this", or a placement check.** Each word makes two cards and the default is 10 new cards a day, so B1 alone takes about 94 days. Someone starting there can skip familiar words only by suspending one card at a time.
3. **Daily new-item setting.** The limits are fixed at 10 cards and 5 grammar points. "Study more" raises them for one day only.
4. **Better typing.**
   - Add ä/ö/ü/ß buttons.
   - Turn off autocorrect and auto-capitalisation on answer boxes. Unverified: that phones alter German input there today.
   - Add an "I was right" or "typo" override: any typo currently counts as "Again".

### Learning

5. **Word-order exercises.** Build a sentence from shuffled words. Suits verb-second, `weil`/`dass` clauses, separable verbs and two-part connectors. The roadmap defers these past v1.
6. **Verb forms trainer.** Drill _gehen – geht – ging – ist gegangen_. Words store no verb forms or auxiliary, so this needs a schema change and content for about 310 verbs; the irregular ones could come first.
7. **More sentences per grammar point.** Most have 5 or 6, shown in a fixed order, so learners may memorise answers instead of the rule. Content only.
8. **Pronunciation and dictation.** Browser speech could read words and examples aloud with no audio files. Unverified: voice quality and offline support, which are likely to vary by device. Reverses the roadmap's "no audio" decision for v1.

### Useful additions

9. **Mistakes and weak spots.** List often-missed words and grammar points, with a session to practise them. The review log already has the grades.
10. **Gender drill that remembers.** It saves nothing today. It could repeat missed nouns and teach patterns such as _-ung_ → _die_.
11. **Search.** Look up any word or grammar point across all levels.
12. **Short reading texts with questions.** Most useful at B1 and B2, with the existing clickable definitions. Needs a lot of writing and review.
13. **Clearer progress.** Home shows only "started"; add "learned" and a forecast of upcoming reviews.

### Not suggested for now

- Leagues, social features and accounts: a lot of work for little learning benefit.
