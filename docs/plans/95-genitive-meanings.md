# Plan 95: No article in genitive meanings

## Problem

To-do item 53 (`docs/todo.md:35`): nineteen reviewed genitive entries at B1 and B2 have a meaning such as "of the film, film's", though a `meaning` takes no article (`docs/agents/content.md:24`). Plan 84 fixed the two drafts of this kind and left the rest to this item (`docs/plans/84-correct-content-and-accept-synonyms.md:32`).

What the content has today:

- The nineteen are there: films, händlers, hauses, körpers and mannes in `content/b1/glossary.json`; energiekonzerns, forschers, gesetzes, jahres, kaisers, kindes, landes, liedes, malers, motors, online-shops, romans, schnees and senders in `content/b2/glossary.json`.
- Three more genitive entries have an article: hochhauses "of a high-rise building, of a tower block" (`content/b1/glossary.json:1087`), arztes "doctor's, of a doctor" and aufenthalts "of a stay, of a visit" (`content/b2/glossary.json:305` and `:311`).
- A meaning shows before the answer, without `base` (`src/lib/glossary/dictionary.ts:75-81`, `src/lib/glossary/GermanText.svelte:27-28`).

## Decisions

1. **Which entries?** All 22 genitive entries with an article: the nineteen and hochhauses, arztes and aufenthalts. They break the same rule, and one test then covers every meaning of this kind.
   - Not taken: the nineteen only. It matches the item's count, but leaves three and needs them excused in the test.
2. **`des` "of the"** (`content/b1/glossary.json:465`) stays. The article is the word's whole meaning.
3. **What replaces "of the X"?** The plain noun ("film"), as most genitive entries already give ("text", "storm", "rain"). It reads well after a preposition ("Während des Films") and beside `des` "of the", and `base` still says "of form" after the answer.
   - Not taken: "film's", as the item suggests and fehlers has. "during film's" reads badly, and films, aufenthalts and schnees are only used after a preposition.
   - Not taken: "X's" except for those three. Two styles inside one plan.
   - Older entries that give "X's" (such as fehlers, sohnes, europas) stay.
4. **Extra senses.** forschers gains "scientist" and landes "state" becomes "federal state", matching the entries for `forscher` and `land` (`content/b2/glossary.json:1783` and `:2939`). Both lines change anyway.
5. **Meanings with an article elsewhere** ("beginning of the month", "the Baltic Sea", "Anna (a first name)") are not changed. The rule in `docs/agents/content.md:24` is qualified to say so: it bars the article for the German noun itself, not one inside an English phrase or name.
6. **How is it pinned?** A test on the real content in `seed.test.ts`: only the article words der, des, eines and vom have a sense that starts "of the", "of a" or "of an". It reads `meaning`, not `base`, because `base` is free text (regens "noun form", sohnes "Sohn").
   - Not taken: picking genitive entries by `base`. It misses seven of them today.
   - Not taken: a lint rule in `lint.ts`. It would need its own fixtures for a mistake only the shipped content can make.
7. **Who reviews the wording?** The user, by approving this plan. Changed entries stay `reviewed: true`, as in plan 84.
8. **Stored data.** None changes: forms and ids are untouched.

## Cycles (one commit each, suite green at every commit)

1. **Take the articles out of the genitive meanings.**
   - Red (`src/lib/content/seed.test.ts`): the forms with a sense matching `/(^|[;,] )of (the|a|an)\b/`, sorted, are `['der', 'des', 'eines', 'vom']`. It fails listing those and the 22 forms below.
   - Change, `meaning` only, in `content/b1/glossary.json` and `content/b2/glossary.json`:

     | Form            | New meaning                     |
     | --------------- | ------------------------------- |
     | films           | film                            |
     | händlers        | dealer, trader                  |
     | hauses          | house                           |
     | hochhauses      | high-rise building, tower block |
     | körpers         | body                            |
     | mannes          | man; husband                    |
     | arztes          | doctor                          |
     | aufenthalts     | stay, visit                     |
     | energiekonzerns | energy company, energy group    |
     | forschers       | researcher, scientist           |
     | gesetzes        | law                             |
     | jahres          | year                            |
     | kaisers         | emperor                         |
     | kindes          | child                           |
     | landes          | country; land; federal state    |
     | liedes          | song                            |
     | malers          | painter                         |
     | motors          | engine; motor                   |
     | online-shops    | online shop; online shops       |
     | romans          | novel                           |
     | schnees         | snow                            |
     | senders         | station, channel; sender        |

   - Docs: `docs/agents/content.md:24`: "no article" becomes no article for the German noun itself (one inside an English phrase or name is fine), and adds that a genitive noun form is given as the plain noun ("film", not "of the film"). In `docs/todo.md`, remove item 53 and its then empty "Corrections" heading.

## Tests touched by user-visible text

None. No test names one of these meanings; e2e builds from `e2e/content` (`package.json:18`).

## Deviations
