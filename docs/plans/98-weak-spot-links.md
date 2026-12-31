# Plan 98: Weak spot words as links, and less noise in two lists

## Problem

To-do item 44 (`docs/todo.md:57`): "Weak spots repeats "missed 2 times" on every row and its words are not links. Search results show both a bullet and a triangle."

- Every weak spot row ends with its count (`src/routes/weak-spots/+page.svelte:87-90`, `:101`). Two misses is the least that lists an item (`src/lib/review/weak-spots.ts:9-10`), so "missed 2 times" is the common value. Nothing on the page says what puts an item there or how the list is ordered.
- A grammar point row is a link to its point (`src/routes/weak-spots/+page.svelte:100`); a word row is plain text (`:84-91`). No page belongs to one word. Search shows a word's plural, forms, topic, example and audio (`src/routes/search/+page.svelte:65-82`) and reads its query from the address (`:22`).
- A search result is a `<details>` in an `<li>` of a `<ul role="list">` with no class (`src/routes/search/+page.svelte:60-66`), so it gets the list's bullet as well as the disclosure triangle. `.tiles` removes markers, padding and gives the rows space (`src/app.css:108-116`). The word list on weak spots has bullets for the same reason.

Searching each of the 1909 lemmas in `content/` with `createSearch` found its own word among the results shown (checked on 2026-12-31 with a throwaway test). For 23 of them it is not the first, as another word has the same spelling.

## Decisions

1. **Where does a word row lead?** To `/search?q=<lemma>`, where the word is listed with its meaning, and one more tap opens its plural, forms, example and audio.
   - Not taken: open the details in place on weak spots, with no link. No navigation and no second tap, but it needs the search result's details moved into a shared component, and the row would not be a link, which the item asks for.
   - Not taken: the deck page. It has no word list.
2. **Does search open the word by itself on arrival?** No. It would change how search behaves, and two words can share a spelling.
3. **How does a word row look?** A tile, like the grammar point rows: the whole row is the link, at least 44px high.
   - Not taken: only the German word underlined as a link. A smaller target, and it differs from the rows below.
4. **How is the repetition cut?** The page says once "Missed 2 or more times in the last 30 days, most missed first.", and a row shows its count only when it is above 2, so a row with no number was missed twice. The line sits below "Practise these", directly above the lists, as practice takes a drawn order and only the lists are most missed first.
   - Not taken: the count on every row, muted. Quieter, but still repeated.
   - Not taken: a short "×2". Terse, and reads oddly aloud.
5. **Where do the numbers in that line come from?** `MIN_MISSES` and `WINDOW_DAYS`, exported from `weak-spots.ts`, so the line cannot drift from the rule.
6. **Search bullet.** Remove the bullet and keep the triangle, which shows the row opens. The list takes the existing `.tiles` class; no new CSS.
7. **What else?** Nothing. The deck page's Suspended list keeps its bullets, and the home link to weak spots is unchanged.

## Cycles (one commit each, suite green at every commit)

1. **One marker on a search result.**
   - Red (`e2e/layout.spec.ts`, beside the search test at `:455`): after searching "brot", the result's `listitem` has `list-style-type` `none`. In the same test the unopened `summary` has `list-style-type` `disclosure-closed`, which is the triangle (guard; the value is an unverified assumption, to be confirmed when the test is written).
   - Change: `class="tiles"` on the words `<ul>` at `src/routes/search/+page.svelte:60`.
2. **Words are links.**
   - Red (`e2e/weak-spots.spec.ts`, in the first test): the link "das Brot → bread, missed 3 times" has `href` `/search?q=Brot`.
   - Red (`e2e/layout.spec.ts`, in the existing "weak spots at 320px" test at `:408`): the link "das Brot → bread" (found without its count) is a tap target, and the parent of its first `span[lang]` does not have `display: flex`. `.tiles a` is a flex box (`src/app.css:89-99`), which would drop the spaces between bare spans.
   - Change: in `src/routes/weak-spots/+page.svelte`, the words `<ul>` gets `class="tiles"`, and each `<li>` holds `<a href={resolve(`/search?q=${encodeURIComponent(card.word.lemma)}`)}>` around one `<span>` with the present content.
   - Same commit: in `docs/agents/study.md:14`, a word row links to search for its lemma and a point row to its point; `README.md:40` says the same for users.
3. **Say the rule once.**
   - Red (`e2e/weak-spots.spec.ts`): the line "Missed 2 or more times in the last 30 days, most missed first." is shown, and the rows read "das Brot → bread, missed 3 times" and "haben in the present tense". In the drawn-order test, `/^bread → /` (`e2e/weak-spots.spec.ts:106`) becomes the exact "bread → das Brot", which pins a word missed twice. The nothing-missed test asserts the line is absent.
   - Change: export `MIN_MISSES` and `WINDOW_DAYS` from `src/lib/review/weak-spots.ts`; in the page, add the line as `<p class="muted">` below "Practise these" and above the first `<h2>`; one function in the page returns ", missed N times" when `misses > MIN_MISSES` and nothing otherwise, and both lists use it.
   - Same commit: remove item 44 from `docs/todo.md`.

## Tests touched by user-visible text

- `e2e/weak-spots.spec.ts:16-19`, `:67-70`, `:104-107`: the row texts. The "haben" row loses its count in cycle 3. `:20-23` finds the point link by a substring of its name, so it still passes.
- `e2e/a11y.spec.ts:268-290` (axe on the list and practice) and `:48-60` (axe on search results) should pass unchanged.
- `e2e/layout.spec.ts:405-426` (weak spots at 320px) passes through the changed row, and cycle 2 extends it.
- `e2e/search.spec.ts` finds rows by `listitem` and `summary`, which stay.
- `e2e/home.spec.ts` pins the home page's weak spots link, which does not change.

## Deviations
