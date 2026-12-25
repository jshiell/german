# Plan 74: search words and grammar points

## Problem

Line numbers are from `64f1107`; plans 72 and 73 land first and will move some of them.

`docs/todo.md:25`: "**Search.** Look up any word or grammar point across all levels." There is no way to do this today.

- Home links only to Flashcards, Grammar and Settings (`src/routes/+page.svelte:140-142`).
- All content is already in the bundle: home imports `virtual:content` (`src/routes/+page.svelte:4`), so search needs no new data.
- Builds hold reviewed content only (`src/lib/content/vite-plugin.ts:42-48`); dev and e2e serve hold everything.
- Decks and points are not grouped by level: each is sorted by its position in its own level's order list (`src/lib/content/validate.ts:84-93`, `146-156`), so levels interleave. Search must order by level itself.
- Glossary entries are in the same bundle as one flat `content.glossary`; a form appears only once across levels (`src/lib/content/validate.ts:99-113`) and a build keeps reviewed entries only (`src/lib/content/reviewed.ts:23`).
- All 129 verb `forms` sets under `content/` are `reviewed: false` (counted 2026-12-25), and a build drops them (`src/lib/content/reviewed.ts:3-9`). Until they are reviewed, searching by verb form finds almost nothing in production; the e2e fixture's forms are reviewed.
- The service worker answers any navigation with the cached shell (`src/lib/offline/cache.ts:75`), so a new route works offline unchanged.

## Decisions

All overridable at approval.

1. **Own `/search` page with a home link "Search".** Keeps home short; the name contains none of "Flashcards", "Grammar" or "Settings", which specs match by substring. The link sits before Settings.
2. **All levels in the built content, ignoring `released`.** The item says across all levels.
3. **German and English, in one box.** No direction switch to set.
4. **Case, umlaut and ß insensitive.** Each text is compared in two folded forms, diacritics stripped (`mude`) and spelled out (`muede`), both with ß as `ss`.
5. **Words match on lemma, plural, forms, gloss and alternatives,** all indexed without article. Not examples, which would bury the word looked up. A leading "der", "die", "das", "to" or "the" is dropped from the query when more text follows, so "die Brote", "to drink" and a wrong-gender "der Brot" all match. A bare "die" still finds "to die". Form search depends on reviewed forms (see Problem).
6. **Grammar points match on title and explanation, title hits first.** Titles match anywhere; explanations only at word starts, as short substrings would fill the list. Title hits rank word start before substring, then by level. Exercise items are not searched, as that would reveal answers.
7. **Word order: whole term, then word prefix, then substring.** Within a rank, a match with accents kept (ignoring case) comes before a folded one ("schon" lists "schon" above "schön"), then level. A term is the lemma (also "sich freuen" and "freuen" as two terms), the plural, a form (a perfect form is two terms, with and without its `hat`/`ist` prefix), an alternative, or one gloss meaning: bracketed notes are removed first, then the gloss is split on `,` `;` `/`, and a leading "to " or "the " is dropped.
8. **At least 2 characters; at most 20 words and 10 points,** with "Showing 20 of N words. Type more to narrow." (likewise "10 of N grammar points"). Bounds the list without paging. The status line comes from a pure function, as the fixture is too small to reach a cap.
9. **Words open in place** with `<details>`. The closed row shows the headword (`lang="de"`), gloss and level; open, it adds plural, first spelling of each form, topic, example and translation, "Hear word" and "Hear example". Grammar results link to `/grammar/[point]`.
10. **The search box takes focus on arrival with an empty query only.** On Back the restored results must not be covered by a phone keyboard (unverified).
11. **The query is kept in `?q=`,** replacing the history entry with no debounce (a delayed call could pull the user back after a link click); an empty query goes to plain `/search`, so Back from a point page restores the results. Uses `goto(url, { replace: true, reset: false })` (`node_modules/@sveltejs/kit/types/index.d.ts`, `GotoOptions`); the root layout keys on pathname only (`src/routes/+layout.svelte:11`), so the page is not remounted.
12. **Nothing is stored:** no streak, progress, export or IndexedDB change.
13. **Glossary definitions** (the user's choice). When the trimmed query equals a glossary form, ignoring case but not accents, one definition line from any level follows the word results, before grammar points. No article stripping, partial match, speak button or cap (a form is unique).

## Cycles (one commit each, suite green at every commit)

Unit tests are in `src/lib/search/search.test.ts`, e2e in the new `e2e/search.spec.ts` unless said.

1. **Match by lemma and gloss, any case.** Red unit test. Add `src/lib/search/search.ts`: `createSearch(content)` returns `search(query)` giving `{ words: { items: { word, level, topic }[], total }, points: { items, total } }`.
2. **Umlaut and ß spellings.** Red: `mude` and `muede` find "müde", `strasse` finds "Straße".
3. **Article, plural, forms, alternatives.** Red: "das Brot", "die Brote", "der Brot", "to drink", "gegangen", "Laib"; a gloss with separators inside brackets, "than / when (once, past)", yields the terms "than" and "when".
4. **Ranking.** Red: whole term before prefix before substring; "schon" before "schön" when "schön" is the earlier level; "gegangen" lists "gehen" before a lower-level "ausgehen"; ties in level order, using input with interleaved levels.
5. **Grammar points.** Red: match title and explanation, title hits first; a mid-word string matches a title but not an explanation.
6. **Minimum length, caps and status line.** Red: one character gives nothing; over 20 words or 10 points returns the cap and the full total; `statusText(results)` covers under 2 characters (empty), "No matches", words only, points only, both, and either list capped.
7. **Page.** Red: "bread" shows "das Brot"; a nonsense query shows "No matches"; `e2e/pages.ts` gets `['/search', 'Search – German Review', h1 'Search']`. Add `src/routes/search/+page.svelte`: "Back to home" link first, h1, `<form role="search">` that prevents submit, input `type="search"` labelled "Search" with autocomplete, autocapitalize, autocorrect and spellcheck off (as in `src/lib/marking/AnswerForm.svelte`), `focusOnMount`, an always-present `role="status"` element outside any `{#if}` holding `statusText`, results in `ul role="list"`, word rows keyed by `word.id` so an open row stays open while typing. Point titles are plain text until cycle 9. Add `src/lib/search/` to the `docs/agents/ui.md` row in `AGENTS.md:20` (run `npm run format`, as the table may re-pad) and search pages to the "Back to home" rule (`docs/agents/ui.md:47`).
8. **Word details.** Red: the closed row shows gloss and level; opening "das Brot" shows "die Brote" and its example; opening "gehen" shows "geht · ging · ist gegangen"; `summary` is at least 44px high. In `src/lib/flashcards/cards.ts`, export the headword helper `german` (`:14`) and extract the joined-forms helper from `formsCards` (`:39-44`) for both to use; the existing `cards` tests guard it. Render the example with `GermanText lang="de"` and reuse `cardDetails` (`:52`). Give `summary` a 2.75rem minimum height in `src/app.css` without `display: flex`, which drops the disclosure triangle.
9. **Grammar results link to the point.** Red: following "word order" lands on its page. Links sit in `ul.tiles`, reusing its tap size.
10. **Glossary definitions.** Red unit tests: "Bin" gives the glossary entry; "bi" gives none; a form with `ü` is not found by its `u` spelling; `statusText` does not say "No matches" when only a definition is found (it says "1 definition"); beside words or points it adds "1 definition" to their counts ("bin" also matches the `e2e-sein` explanation "ich bin"). The query is NFC-normalised before the exact comparison, as `createDictionary().lookup` does (`src/lib/glossary/dictionary.ts:53`). Red e2e: "bin" shows "bin (sein, ich form): am". `search` adds `definition?: GlossaryEntry` from `content.glossary`; the page renders it with `definitionLines(entry.form, [entry], true)` (`src/lib/glossary/dictionary.ts:75`) in a `<p data-testid="glossary-match">`. The fixture entry is in `e2e/content/a1/glossary.json`.
11. **Speak buttons.** Red, with `stubSpeech`: each button speaks the word (`spokenWord`, `cards.ts:19`) or the example, and is described by the headword. One `germanSpeech()` for the page; add an optional `describedby` prop to `src/lib/speech/SpeakButton.svelte`.
12. **Query in the URL.** Red: wait for `?q=` in the URL, open a point from the results, go back, query and results are still there and the box is not focused; `/search?q=brot` opens with results; clearing the box leaves `/search`. Use `goto(resolve(`/search?q=${encodeURIComponent(query)}`), { replace: true, reset: false })` (`resolve`, as lint rejects a plain string), and `focusOnMount={query === ''}` (`src/lib/focus.ts:6`). That TypeScript accepts the template string in `resolve` is unverified: check it first.
13. **Home link.** Red: `e2e/home.spec.ts` follows "Search" to the page; add `/^Search$/` to the tap targets (`e2e/layout.spec.ts:203-209`). Add the link in `src/routes/+page.svelte`.
14. **Guard: accessibility and layout.** Two states, as no fixture query shows both a word result and a definition: "brot" with its row open, then "bin" for the definition. In each, with speech stubbed, axe in light and dark, and at 320px nothing scrolls sideways and summary, buttons and input are tap targets. Add no fixture word (`e2e/a11y.spec.ts`, `e2e/layout.spec.ts`).
15. **Docs.** `README.md` ("Using the site", including that verb-form search needs reviewed forms; pages list at `:93`; `src/lib` folders at `:95`); remove item 11 from `docs/todo.md`; add to `docs/manual-checks.md`: on a phone, type a query with and without umlauts and confirm the keyboard does not autocorrect it, the list keeps up with typing and focus stays in the box. Phone keyboard and speed behaviour are unverified assumptions until then.

Tests assert on named results, not fixture-wide totals, since plan 73 adds a fixture deck.

## Tests touched by user-visible text

No existing string changes. Additions: a row in `e2e/pages.ts`, a name in the home tap-target list (`e2e/layout.spec.ts:203-209`), a link test in `e2e/home.spec.ts`. The existing home link tests (`e2e/home.spec.ts:4-26`) match "Settings", "Flashcards" and "Grammar", none of which "Search" contains.

## Deviations
