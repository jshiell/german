# Content

- Content is `content/levels.json` plus one file per deck and per grammar point under `content/<level>/`. The rules are in `src/lib/content/schema.ts` and `validate.ts`; `npm run validate-content` adds the ones in `lint.ts`. The dev server, the build and `content-report` skip the lint tier, so unfinished content still builds.
- Choice distractors may not repeat, because equal options crash the keyed each. Glosses are unique within a deck, because an en-de card shows the gloss and accepts one lemma.
- The order in `content/levels.json` decides the home study link, the new-card and new-point order, and the lists. List each new file in the commit that adds it.
- A word's `alternatives` are content only, so no version bump.
- A grammar `explanation` is split into paragraphs at blank lines, so splitting a long one is a whitespace-only edit.
- A grammar item's `noun` goes after `accepted` / `distractors` and before `reviewed`. It is content only: no export or IndexedDB change. `seed.test.ts` requires it on every determiner gap, apart from a few exempt ids, and pins the count per level, so a new determiner item needs `noun` and a bumped count.
- A noun's `plural` is stored bare: the app adds `die`.
- Everything in `e2e/content` must be reviewed. It releases no level, so validation accepts an unreviewed fixture and the build silently drops it.
- A level listed in `released` may contain no unreviewed content. The dev server shows unreviewed content and the build drops it.
- Restart the dev server after adding a content file: it watches only the files that existed at start, because watching the directory breaks `npm run dev` on Vite 8.
