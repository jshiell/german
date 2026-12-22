# Plan 48: Close the content bundle size item

Item 5 of `docs/todo.md`. Branch `48-close-content-bundle-item`.

## Problem

Item 5 says all content ships in one virtual module and its size is unmeasured: measure the built chunk first, and split per level only if it matters.

`src/lib/content/vite-plugin.ts` returns the whole tree as `export default ${JSON.stringify(content)}`. Six route files import it (`src/routes/+page.svelte`, `flashcards/+page.svelte`, `flashcards/[deck]/+layout.ts`, `grammar/+page.svelte`, `grammar/[point]/+layout.ts`, `grammar/practice/+page.svelte`).

Measured at `0b9a699` with `npm run build`, client output only:

| What                                                   | Minified | gzip   | brotli |
| ------------------------------------------------------ | -------- | ------ | ------ |
| Content chunk                                          | 480 kB   | 131 kB | 106 kB |
| All client JavaScript (content chunk included)         | 788 kB   | 245 kB | 208 kB |

- Parsing and evaluating the content chunk takes about 13 ms (median of 20 runs in Node on the development machine). Not measured on a phone.
- Content as JSON is 525 kB: decks 382 kB, grammar 143 kB. An A1 learner needs about 97 kB of it (decks 72 kB, grammar 25 kB).
- All four levels are released, with 397, 431, 471 and 426 words (1,725) and 88 grammar points, past the roadmap's guide of about 300 words and 15 points per level (`docs/plans/1-german-review-site.md`, decision 19). So little further growth is expected.
- The chunk has a content-hashed name, so it can be cached until the content changes. That a host compresses and caches it is an unverified assumption: no host is chosen in the repo.

## Decisions

1. **No split** (user). About 130 kB downloaded once per content change does not justify making every content reader, including two route `load` functions, async with loading and failure states.
2. **No size check in the gate** (user).
3. **The measurement lives here only.** `docs/agents/` holds rules, not figures that go stale.

## Cycles (one commit each, suite green at every commit)

1. **Remove todo item 5** (docs only, TDD-exempt). Item 7 keeps its number; in it, replace "only if item 1 makes the narrower type useful" with "only if something else makes the narrower type useful", since item 1 is no longer in the list. Commit this plan file with it: it is the only record of the measurement. Files: `docs/todo.md`, `docs/plans/48-close-content-bundle-item.md`.

## Tests touched by user-visible text

None.

## Deviations
