# Plan 99: Deck and grammar lists that are easy to scan

## Problem

To-do item 41 (`docs/todo.md:54`): the deck list is long and flat (42 decks at B1, not the item's "about 25") with nothing to show which decks are started, due or finished; topics appear as raw slugs; "Practise due" does not look like the main action and does not say it includes new points.

- The deck list links show `deck.topic` alone and read no progress (`src/routes/flashcards/+page.svelte:21-27`). The grammar list is the same with point titles (`src/routes/grammar/+page.svelte:22-28`).
- `topic` must equal the file name (`src/lib/content/validate.ts:229-230`) and is part of the deck's URL (`src/lib/flashcards/decks.ts:5-7`), so it cannot hold a proper title. There are 159 deck files.
- `topic` is shown on the deck list, in the heading and `<title>` of the deck, study and gender pages (`src/routes/flashcards/[deck]/+page.svelte:60-63`, `study/+page.svelte:35-38`, `gender/+page.svelte:73-76`), on the search result's "Topic:" line (`src/routes/search/+page.svelte:76`) and in home's study link (`src/routes/+page.svelte:232`). Grammar points already have titles.
- "Practise due" is a plain outlined link (`src/routes/grammar/+page.svelte:21`) to mixed practice, which queues due points and new ones (`src/lib/grammar/queue.ts:17-36`).

## Decisions

1. **Where do deck titles live?** A `title` field in each word file, beside `topic`, which stays the file name and URL.
   - Not taken: make the title from the slug in code. No content edits, but it gives "Verbs prepositions", "Quantity time" and "Technology b2".
   - Not taken: a title map in `content/levels.json`. One file to edit, but a second place to list every deck.
2. **Is `title` required?** Optional in the schema, with the slug shown when absent; a test over the real content requires it on every deck, unique within its level. The field takes the schema's one-line text, so it cannot be empty. A required field would mean editing the deck literals in about a dozen passing tests.
3. **How are titles written?** English, sentence case, no level suffix: "Food", "Public transport", "Verbs with prepositions". Each is chosen from the deck's words, not only its slug. They are listed under "Deck titles" to be corrected before approval, and go in one commit per level.
4. **Where is the title shown?** Everywhere `topic` is shown now.
5. **What does a deck's note say?** A second, muted line inside the link.
   - None until a card that is not suspended is started. Most rows are untouched, and "Not started" on each would be noise. A deck with every card suspended has none, rather than "All learned". An unreadable schedule counts as new, as on home.
   - "3 of 40 cards started", then " · 5 due" when cards are due today.
   - "All learned" in place of the count when every card is learned (interval of 21 days or more, as home counts it), then " · 5 due" when due. This is what "finished" means here.
   - New cards are not counted as due: the daily allowance is shared by all decks, so each untouched deck would claim the same cards.
   - Suspended cards are left out of both numbers, so a deck with one can still finish. Home's totals keep counting them.
   - Not taken: "finished" as every card started. Reached sooner, but says nothing about recall.
6. **What does a grammar point's note say?** "Due", else "Learned", else "Started", else nothing. A suspended point has none.
7. **Are the lists reordered or grouped by state?** No. Content order is the order new cards come in.
8. **How does "Practise due" look?** Filled (`.actions.pending`) when mixed practice has something queued, outlined otherwise, as filled means waiting on home.
   - Not taken: always filled. Always the main action, but it then promises work that is not there.
9. **Its label?** "Practise due and new points", with no count.
10. **When are notes read again?** On load, on return to the tab and after a sync merge, as home does. The list and the practise link are drawn once that read has ended, so nothing changes under the finger.
    - Known limit: `WithLevel` reads the level once, on mount (`src/lib/WithLevel.svelte:15-22`), so a level changed by a sync shows on the next visit, as now.
11. **If reading progress fails?** Home's alert, "Progress storage is unavailable: …", with the list still usable and no notes. `WithLevel` only reads the level, so it would not report this.

## Deck titles

Proposed, per level in list order (slug: title). Correct any before approval.

### A1 (34)

greetings: Greetings; basics: Basics; numbers: Numbers; personal: Personal details; amounts: Amounts and measures; family: Family; food: Food and drink; animals: Animals; body: The body; clothes: Clothes; colours: Colours; days: Days of the week; months: Months; rooms: Rooms; furniture: Furniture; town: In town; transport: Transport; school: School; jobs: Jobs; hobbies: Hobbies; weather: Weather and seasons; shopping: Shopping; restaurant: At a restaurant; time: Time words; clock: Telling the time; travel: Travel; health: Health; adjectives: Adjectives; verbs: Verbs; movement: Verbs of movement; questions: Question words; countries: Countries and languages; teens: Numbers 11 to 19; tens: Zero and the tens.

### A2 (43)

prepositions: Prepositions; connectors: Connecting words; irregular: Irregular verbs; reflexive: Reflexive verbs; communication: Communicating; adverbs: Adverbs; people: People; household: Around the house; kitchen: Kitchen; places: Places in town; directions: Directions; railway: Train travel; traffic: Road traffic; hotel: At a hotel; holiday: Holidays; feelings: Feelings; character: Character; appearance: Appearance; doctor: At the doctor; sports: Sport; technology: Technology; office: At work; course: Language course; money: Money and banking; mail: Post and email; nature: Nature; ordinals: Ordinal numbers; celebrations: Celebrations; culture: Art and culture; opposites: Opposites; separable: Separable verbs; everyday-verbs: Everyday verbs; verbs-dative: Verbs with the dative; positions: Putting and placing; modals: Modal verbs and werden; two-way: Two-way prepositions; small-words: Small words; adjectives: Adjectives; everyday-nouns: Everyday nouns; family: Family; food: Food; housing: Housing; phrases: Useful phrases.

### B1 (42)

work: Work; health: Health care; travel: Travel abroad; public-transport: Public transport; home-life: Renting a home; offices: Offices and forms; shopping: Shopping; relationships: Relationships; emotions: Emotions; linking: Linking words; adverbs: Adverbs; verbs-prepositions: Verbs with prepositions; verbs: Verbs; strong-verbs: Strong verbs; separable-verbs: Separable verbs; reflexive: Reflexive verbs; education: Education; media: News and media; internet: Internet; society: Society; economy: Economy; environment: Environment; body: The body; city: City life; appliances: Appliances and tools; personality: Personality; opinions: Arguments and opinions; abstract: Abstract ideas; quantity-time: Quantities and periods; adjectives: Adjectives; descriptive: Describing things; participles: Participle adjectives; leisure: Leisure; arts: The arts; cooking: Cooking; geography: Geography and history; science: Science; weather: Extreme weather; discussion: Discussion; verbs-change: Verbs of change and action; verbs-life: Verbs for life events; qualities: Qualities.

### B2 (40)

politics: Politics; law: Law and crime; finance: Finance; business: Business; careers: Careers; research: Research; social-issues: Social issues; migration: Migration; press: The press; technology-b2: Technology; medicine: Medicine; psychology: Psychology; lifestyle: Lifestyle; energy: Energy; agriculture: Farming; ecology: Ecology; culture: Culture; literature: Literature; history: History; ethics: Ethics; tourism: Tourism; urban-planning: Urban planning; infrastructure: Infrastructure; sport: Competitive sport; abstract-nouns: Abstract nouns; development: Change and development; cause-effect: Cause and effect; comparison: Comparison; time-sequence: Time and sequence; attitudes: Attitudes; behaviour: Behaviour; communication: Communication; verbs-prepositions-b2: Verbs with prepositions; nouns-prepositions: Nouns with prepositions; verbs-formal: Formal verbs; verbs-prefix: Verbs with prefixes; adjectives-formal: Formal adjectives; adjectives-participles: Participle adjectives; connectors-adverbs: Connecting adverbs; fixed-phrases: Fixed phrases.

## Cycles (one commit each, suite green at every commit)

1. **Decks can have a title; the deck list shows it.**
   - Red (`src/lib/flashcards/decks.test.ts`): `deckTitle` gives the title, or the topic when there is none. Red (`src/lib/content/validate.test.ts`): an empty title is rejected.
   - Red (`e2e/flashcards.spec.ts`): the deck list link `toHaveText('Food')`, as a role name would match "food" already.
   - Change: `title: line.optional()` in `WordFileSchema` (`src/lib/content/schema.ts:23`, `:103-108`) and `title?: string` on `Deck` (`:276`); `deckTitle` in `decks.ts`; the list uses it; `title` in the four `e2e/content` word files ("Food", "House", "Verbs", "Endings").
2. **Deck, study and gender pages use it.**
   - Red (`e2e/pages.ts:18`, `:21`, `:24`): titles "Food – German Review", "Study Food – German Review", "Gender drill Food – German Review".
   - Change: heading and `<title>` of the three pages use `deckTitle`.
3. **Search and home use it.**
   - Red (`e2e/search.spec.ts:54`): "Topic: Food". Red (`e2e/home.spec.ts`): the study link `toHaveText('Study 6 cards in Food')`.
   - Change: `createSearch` sets the hit's `topic` to `deckTitle(deck)` (`src/lib/search/search.ts:143-145`); `src/routes/+page.svelte:232` uses `deckTitle`; the case-sensitive regex at `e2e/layout.spec.ts:231` becomes `in Food`.
4. **A1 titles.**
   - Red (`src/lib/content/seed.test.ts`): an `it.each` over levels, starting with A1: every deck has a title and no two share one.
   - Change: `title` in the A1 word files, from the table above; `docs/agents/content.md` and README's "Adding content" say a new deck needs one.
5. **A2 titles.** Red: add A2 to the `it.each`. Change: its word files.
6. **B1 titles.** Red: add B1. Change: its word files.
7. **B2 titles.** Red: add B2. Change: its word files.
8. **"Practise due and new points".**
   - Red (`e2e/grammar.spec.ts:50`, `e2e/layout.spec.ts:247`): the full new label (the old one is a substring of it, so `grammar.spec.ts:50` uses `toHaveText`). In `grammar.spec.ts`: the link's paragraph has class `pending` with new points to practise, and not after `importRecords` with limits of 0 points (the link is asserted visible first); it gains `pending` again after the clock moves to the next day with a due point and `visibilitychange` is dispatched, as `e2e/home.spec.ts:417-429` does; with `IDBObjectStore.prototype.getAll` made to throw by `addInitScript`, the alert shows and the link and list are still there.
   - Change: in `src/routes/grammar/+page.svelte`, the label; read records, log, allowance and limits with `createReloader`, with the load on mount, `syncer.onMerged` and `visibilitychange` of `src/routes/+page.svelte:31-78`, `:158`, moved into a small shared piece if cycle 9 would copy it; render the link and list once that read has given a value or an error; add `pending` when `studyCounts({... extra: extraToday(allowance, now)}).points > 0`, the number home uses; show the reloader's error as `<p role="alert">Progress storage is unavailable: …</p>`.
   - Same commit: `docs/agents/ui.md` says when this link is filled.
9. **Deck notes.**
   - Red (new `src/lib/stats/notes.test.ts`): each case of decision 5, including all cards suspended, only a suspended card started, and an unreadable schedule.
   - Red (`e2e/flashcards.spec.ts`): after importing one due `e2e-brot` card, the "Food" link contains "1 of 6 cards started · 1 due"; with `getAll` throwing, the alert shows and the list is still there. Guard: with nothing imported the link, once visible, holds no "started".
   - Red (`e2e/a11y.spec.ts`): a state with a level and a noted deck, scanned in both schemes, is a guard for contrast; the same state at 320px keeps the tile inside the viewport (guard, in `e2e/layout.spec.ts`).
   - Change: `deckNote` in new `src/lib/stats/notes.ts`, using `queueWithin` with an allowance of 0 for the due count, the learned rule exported from `src/lib/stats/progress.ts:23-26` and `plural()`; the list page reads records as in cycle 8, renders the list once read, and shows the note. The link holds one `<span>` around title and note, since `.tiles a` is a flex box (`src/app.css:89-99`); a `.note` rule in `app.css` puts the note on its own line.
   - Same commit: `docs/agents/ui.md` records the deck note.
10. **Point notes.**
    - Red (`notes.test.ts`): each case of decision 6.
    - Red (`e2e/grammar.spec.ts`): with a due `e2e-sein` record its link contains "Due", and then the other point's has no note.
    - Guard (`e2e/a11y.spec.ts`, `e2e/layout.spec.ts`): the same scan and 320px check for the grammar list.
    - Change: `pointNote` in `notes.ts`; the grammar list shows it, marked up as in cycle 9.
    - Same commit: `docs/agents/ui.md` records the point note; `README.md` says the lists show progress; item 41 leaves `docs/todo.md`; a check goes in `docs/manual-checks.md` for the lists on a phone.

## Tests touched by user-visible text

- `e2e/pages.ts:18`, `:21`, `:24`: deck page titles (cycle 2).
- `e2e/search.spec.ts:54`: "Topic: food" (cycle 3).
- `e2e/layout.spec.ts:231`: case-sensitive `/…in food$/` (cycle 3).
- `e2e/grammar.spec.ts:50`, `e2e/layout.spec.ts:247`: "Practise due" (cycle 8).
- Unchanged, as these are string names, which Playwright matches regardless of case and by substring: `e2e/flashcards.spec.ts:28`, `:36`, `e2e/layout.spec.ts:244`, `e2e/keyboard.spec.ts:520`, `e2e/home.spec.ts:278`, `:627` (unverified assumption; each cycle's full gate settles it).

## Deviations
