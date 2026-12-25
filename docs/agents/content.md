# Content

- Content is `content/levels.json` plus one file per deck and per grammar point under `content/<level>/`, and an optional `content/<level>/glossary.json`. The rules are in `src/lib/content/schema.ts` and `validate.ts`; `npm run validate-content` adds the ones in `lint.ts`. The dev server, the build and `content-report` skip the lint tier, so unfinished content still builds.
- Choice distractors may not repeat, because equal options crash the keyed each. Glosses are unique within a deck, because an en-de card shows the gloss and accepts one lemma.
- The order in `content/levels.json` decides the home study link, the new-card and new-point order, and the lists. List each new file in the commit that adds it.
- A word's `alternatives` are content only, so no version bump.
- A grammar `explanation` is split into paragraphs at blank lines, so splitting a long one is a whitespace-only edit.
- A grammar item's `noun` goes after `accepted` / `distractors` and before `reviewed`. It is content only: no export or IndexedDB change. `seed.test.ts` requires it on every determiner gap, apart from a few exempt ids, and pins the count per level, so a new determiner item needs `noun` and a bumped count.
- An `order` item is a sentence built from `tiles`: `translation` is the prompt, `accepted` lists every natural word order as a written sentence, and it has no `sentence` or `noun`. Tiles hold no punctuation, are authored already scrambled, and are lower-case unless German always capitalises them (the first word built is capitalised on screen). Words that only move together may share a tile. The validator rejects an accepted sentence the tiles cannot build, and tiles listed in an accepted order.
- A verb may have `forms`: `present` (er/sie/es), `past` and `perfect` (with `hat` or `ist`), written without the pronoun. Each is a list of accepted spellings with the first one shown; add a variant only if it is right for the sense in the entry’s gloss. They have their own `reviewed` flag: unreviewed forms are allowed even in a released level, and the build drops them, which leaves the word and its other cards. Only reviewed forms make a verb forms card.
- A noun's `plural` is stored bare: the app adds `die`.
- Everything in `e2e/content` must be reviewed. It releases no level, so validation accepts an unreviewed fixture and the build silently drops it.
- A glossary entry gives the meaning of one form that the word lists do not spell out, or spell with the wrong sense: it wins over them at every level, so its `meaning` lists every sense a learner is likely to meet, a noun sense included. A form appears in one glossary only.
- A glossary `meaning` is English only, with no case, gender, number or person label and no article: it shows before a gap is answered. Notes go in `base`.
- A level listed in `glossed` in `content/levels.json` needs a definition for every clickable word; `npm run validate-content` names the missing ones.
- Unreviewed glossary entries are allowed in a released level. The build drops them, so their words cannot be clicked in production until reviewed.
- A level listed in `released` may contain no unreviewed word or grammar point. Unreviewed grammar items may wait in it, as long as each point keeps a reviewed one. The dev server shows unreviewed content and the build drops it.
- Restart the dev server after adding a content file: it watches only the files that existed at start, because watching the directory breaks `npm run dev` on Vite 8.
