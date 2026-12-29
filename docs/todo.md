# To do

Proposals from a technical, language, UX and feature review at `021fedb` on 2026-12-28, added to what was left from the review of 2026-12-23. None of these is planned or approved yet.

**How it was checked.** The code and content were read, part of the unit suite was run, and the built app was driven in Chromium with screenshots at phone and desktop width. "Reproduced" means seen happening; the rest comes from reading the source. Not run: `npm run verify`, the full e2e suite, the Docker image, a real phone, or a screen reader. Judgements about CEFR level come from general knowledge of the Goethe lists, not from checking a list.

## Technical review

### Bugs

21. **Focus and wording at the end of a session.** Unsuspend drops focus to the page body. The finished screen focuses nothing when there is no "more" button or nothing was reviewed. After suspending every card it says "Nothing to study", as if there had been no session.
22. **Smaller fixes.**
    - Importing a file that is not JSON shows a double full stop. Importing a newer backup shows "schemaVersion: Invalid input: expected 3"; sync already has a clear message for this.
    - The export file name uses the UTC date, so it can be a day out. Use `dayKey`.
    - Searching "man" lists "der Mann" above "man": its meaning is "man", so they tie, and the tie goes to the lower level. Prefer a match on the German word.
    - A double click on a word-order tile also adds its neighbour.
    - The Rollback section of `docs/deploy.md` should warn that rolling back past an IndexedDB version bump makes progress unavailable until the newer version is back. This is reasoned from how IndexedDB works, not tested, and cannot happen with today's versions.
51. **The first showing of a choice question is predictable.** A point that opens with a choice question offers the right answer first on its first showing; 41 of the 88 points do. A new point's second sentence has it last if it is a choice. An offset made from the item's id would vary it, but would change the order that two e2e specs pin.
52. **"I know this" can half-save.** A word's two cards are written one at a time (`markWordKnown` in `src/lib/flashcards/review.ts`). If the second write fails, pressing again marks only the second, which can leave the first on screen, and it loses its one-day delay. Writing both in one transaction would fix it. From reading the source.

### Architecture

Sound; no restructuring is needed. Merging, sync, day arithmetic across clock changes, the service worker and scheduling were all checked and held up.

23. **Share the card-or-gap exercise.** `src/routes/review/+page.svelte` and `src/routes/weak-spots/+page.svelte` repeat the same switch between card and grammar exercises, and `GrammarPractice.svelte` repeats part of it.
24. **Move `src/lib/agents-doc.ts` out of the app library.** Only its test uses it. Low value.

### Leave alone

- `ProgressStore` as one interface: one implementation, and no test or caller needs a narrower type (plan 52)
- `Clock` injection and `day.ts` as the only owner of day arithmetic
- The `store.contract.ts` shared contract tests
- `virtual:content` with build-time reviewed filtering
- The e2e fixture content tree
- The single global stylesheet
- `docs/plans/`: the plan lookup and numbering rule, the `## Deviations` sections the audit reads, and the roadmap link in AGENTS.md all depend on the current layout
- The gap between reading a record and saving its review in `src/lib/scheduling/review.ts`: two tabs would have to grade the same item within milliseconds

## Language review

The German is very good. No wrong article, plural or verb form was found, and no choice question has a distractor that is also correct. The weakness is some examples above their level.

The 224 draft grammar items and 129 draft verb-form sets still need your own review (`docs/manual-checks.md`).

### Corrections

53. **Glossary meanings that start "of the".** `docs/agents/content.md` allows no article in a `meaning`. Nineteen reviewed genitive entries at B1 and B2 (from films to senders) start with an article. Most read "of the X, X's", where only the first half needs to go. online-shops has no "X's" form to keep, and landes, motors and senders have a second "of the" later in the meaning.

### Level

30. **Simplify examples that are above their level.**
    - A1: Geburtstag (Perfekt and dative), Junge (weak noun), regnen ("Morgen soll es regnen"), links (a wenn clause; use "Gehen Sie nach links."). The examples for Obst, Stunde, Monat, Woche, Jahr, kurz and Friseur are stilted.
    - A2: beginnen and schließen use the simple past, taught at B1. The A2 verb-form drafts ask for past forms too, so decide whether that is intended.
    - B1: Kultur, König (causative lassen), erledigen, `n-declension-mensch`. The words sodass, indem and falls are B1 cards, but their grammar point is B2. Preisnachlass duplicates Rabatt; Ermäßigung now has its own card.
31. **Everyday words placed late.** Many A1 words are at A2: geben, finden, helfen, fragen, stehen, liegen, suchen, bleiben, wollen, mit, für, von, zu, nach, aus, bei, auch, nur, dann, noch, schon, Toilette, Fahrkarte, Post, Polizei. At B1 but easier: ausfüllen, Unterschrift, Einladung, breit, backen, Glück. Before moving any, check what happens to stored progress; ids must stay the same and never be reused.

### Coverage

33. **Add the missing grammar points.**
    - A1: um, am and im with times; the imperative; müssen (already an A1 word) and wollen. All are at A2 now.
    - A2 or B1: the superlative before a noun (der schnellste Zug), which no level teaches.
    - B2: reported questions and commands; conditions without wenn; dennoch, jedoch and allerdings; da and zumal; adjectives with fixed prepositions; the impersonal passive.
34. **Fill gaps inside existing points.** `prepositions-place` never tests in, an, im or am. The possessives never test formal Ihr, or ihr meaning "their". Nominalisation drills only -ung nouns. The verb bestehen auf has no verb forms.
35. **Add word-order items at B2.** There are none; A1 and A2 have 6 each and B1 has 3. B2 word order is where they would help most.

## UX review

The layout is clean and readable on a phone and on a desktop, in light and dark mode. The main problems are missing guidance and weak feedback.

36. **Make a level choice possible from home.** With no level set, home shows only "Choose a level to see your progress", with no link and no explanation of the app. The A1 to B2 row looks like a picker but is plain text. Make it the picker, and add a line on how to start.
41. **Make the deck and grammar lists easier to scan.** B1 has about 25 decks in one flat list with nothing to show which are started, due or finished. Topics appear as raw slugs ("public-transport", "Study greetings", "food" as a heading). Give them proper titles and a short progress note, and make "Practise due" look like the main action; its label should also say it includes new points.
42. **Tidy the card controls.** Suspend sits beside Reveal before the answer is shown, with no explanation. Move it away from the main action and say what it does. The four grade buttons look the same and do not hint at what they do; item 47 covers intervals and keys.
43. **Split up Settings.** Study options, sync, backup and import share one long page. Group them under headings, put the storage warning beside Export instead of under Sync, and explain what "Start syncing" does before it is pressed. The last-sync time uses the browser's date format, unlike the rest of the site.
44. **Small points.** Weak spots repeats "missed 2 times" on every row and its words are not links. Search results show both a bullet and a triangle.
54. **English hints are read as German.** A gap sentence is marked `lang="de"` as a whole, so a hint such as "(the)" gets the German voice. The data does not say which language a hint is in.
55. **German still unmarked for screen readers.** German inside grammar explanations, definition lines, the grammar gender note and the deck page’s Suspended list has no `lang="de"`.
56. **Make right, wrong and slightly wrong results look different.** The feedback box looks the same for every result apart from its left edge: green when right, red when wrong (`src/lib/marking/Feedback.svelte`, `src/app.css`). An answer accepted with a note gets the same green edge as an exact one, and a small typo is marked wrong. Give each category its own styling, for example a light green background for right. Decide what counts as slightly wrong, such as a typo, and whether it passes.
57. **Offer all of a day's reviews from the start of the day.** A card is due at its exact time (`dueAt <= now` in `src/lib/scheduling/queue.ts`), so more can appear when the page is refreshed later the same day. Everything due at any time that day should be offered from midnight local time. Decide what happens to a card graded in a session that the scheduler wants back minutes later.
58. **Investigate weak spots practice repeating the same questions.** It appears to present the same questions every time. The source suggests why: practice saves nothing, so the list only changes through misses elsewhere, ageing out or suspension, in a fixed order (most misses first), and each grammar point starts on the same sentence with the same option order (`src/lib/review/weak-spots.ts`, `docs/agents/study.md`). That is intended today. Reproduce it, then decide whether to vary the sentence and order, or to let practice count. From reading the source.

## Feature suggestions

### Useful additions

12. **Short reading texts with questions.** Most useful at B1 and B2, with the existing clickable definitions. Needs a lot of writing and review.

Added on 2026-12-28, most useful first:

45. **Study a whole level in one session.** New and due cards from every deck of the level, within the daily limit. Today each deck is its own session, so a daily routine means opening several.
46. **Undo the last grade, Suspend or "I know this".** None can be undone in the session now.
47. **Next interval and number keys on the grades.** Show when each grade brings the card back ("Good, 4 days") and accept keys 1 to 4.
48. **A word list for each deck.** Browse the words with meaning, example, audio and progress before studying or to revise. Today a deck's words are visible only one card at a time or through search.
49. **Listening practice with sentences.** Hear an example and type it. The sentences and speech exist; it needs a German voice and a marking rule for whole sentences.
50. **Mark a whole deck as known.** Someone starting at B1 would not have to dismiss easy words one by one. Worth less than the others, and it needs item 46 or a confirmation step.

### Not suggested for now

- Leagues, social features and accounts: a lot of work for little learning benefit.
- A placement test: choosing a level by hand is enough for a site this size, and item 50 covers known words.
- Remembering the Listen or Typed choice: they are deliberately not stored.
