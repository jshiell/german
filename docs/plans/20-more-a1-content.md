# Plan 20: More A1 content

Implements items 2 to 6 of section 4 of `docs/a1-review.md`: missing core words, numbers 0 and 21 to 100, time words, varied verb examples and feminine job forms. Content only. Drafted by me, reviewed by the user, as in plans 10 and 17. Implement on a new branch `20-more-a1-content` from main.

## Problem

- Review section 4 lists what an A1 learner still cannot study (re-checked against the tree: no id below exists yet; the review's lower-priority list, Bär, Hase, Schiff, Pilot and Landkarte, already exists in full):
  - core words: ja, nein, nicht, und, aber, oder, sehr, gern; the verbs sein, haben, arbeiten, spielen, nehmen, schlafen, müssen, mögen; Mann, Frau, Freund, Eltern, Bahnhof, Arbeit, Tasche; kalt, warm, heiß, müde, teuer, billig; Fleisch, Gemüse, Obst, Kartoffel, Reis; wie viel;
  - numbers stop at 20 (`numbers` is 1 to 10, `teens` is 11 to 20);
  - telling the time: plan 17 decision 5 assigns it to the `time` deck, which holds only adverbs;
  - `verbs` (12 of 12) and `movement` (9 of 10) examples all use _wir_, so the example hides which form a verb takes (`content/a1/words/verbs.json`, `movement.json`; `rennen` is the exception);
  - jobs are masculine only (`jobs.json`: Lehrer, Arzt, Koch, Verkäufer, Polizist, Bäcker, Ingenieur, Friseur, Fahrer, Pilot).
- A1 is released with 300 words and 76 items, all reviewed. A released level may hold no unreviewed content (`validate.ts:40-42`), so A1 is un-released while drafting and re-released at the end, as in plan 17. No route or component reads `released`; `build` drops unreviewed content, so nothing ships unreviewed.
- Plan 19 now shows `example` and `plural` on the card, so each countable noun needs a `plural`, and the example's person matters.
- Plan 17 decision 9 says an example uses the lemma and a gendered pair has one form only. Items 5 and 6 relax both (decisions 6 and 7).
- Ids never repeat once shipped: no new id collides with the 300 existing (checked by script). `der-morgen` is the noun id (the adverb `morgen` exists).
- What pins the real tree: `src/lib/content/seed.test.ts` (validates; every A1 deck and point is listed in `order.A1`), `virtual-content.test.ts` (ids `sein-present`, `food`), `cli.test.ts` (a line per level) and `npm run validate-content`. No test pins German text or counts.
- Unverified: the German and English judgements in my drafts are mine, checked only by the user's review.

## Decisions

1. **Scope** (user's answers). 68 new words (8 + 1 + 8 + 4 + 1 + 1 + 1 + 6 + 5 + 10 + 13 + 10), 21 rewritten examples, 10 renamed masculine job glosses, no new grammar item or point. Expected end state: 368 words, 15 points, 76 items, all reviewed.
2. **Un-release A1 first, re-release last** (user's answer, as plan 17). New and changed words are `reviewed: false`; I never set `reviewed: true` on my own.
3. **Placement: mixed** (user's answer). New decks only where none fits: `basics`, `tens`, `clock`. Everything else joins a fitting deck, appended at the end, so existing card order and stored progress (keyed by id) are untouched. Deck size (7 to 12) stays a guide, not a gate.
4. **Words** (ids ASCII; `pos` and article as shown; plural omitted where none is natural):
   - `basics` (new, 8, all `pos: "other"`): ja, nein, nicht, und, aber, oder, sehr, gern.
   - `questions` (+1): `wie-viel` (`pos: "phrase"`, "how much / how many"). It is typed as two words, so "wieviel" is marked wrong, and it is the only `phrase` among the `other` W-words; both flagged for the user's review.
   - `verbs` (+8): sein, haben, arbeiten, spielen, nehmen, schlafen, `muessen`, `moegen`.
   - `family` (+4): Mann (der, Männer), Frau (die, Frauen), Freund (der, Freunde), Eltern (`pos: "other"`, `article: "die"`, "parents", no plural; plural-only per plan 17 decision 9). The article on a non-noun is allowed by the schema; it makes typed "die Eltern" accepted (`typed.ts:12` looks at `article`), while `pos` keeps it out of the gender drill and the plural line (reviewer finding, user's answer).
   - `transport` (+1): Bahnhof (der, Bahnhöfe). `jobs` (+1): Arbeit (die, "work"). `clothes` (+1): Tasche (die, Taschen, "bag").
   - `adjectives` (+6): kalt, warm, `heiss`, `muede`, teuer, billig.
   - `food` (+5): Fleisch (das), Gemüse (das), Obst (das), Kartoffel (die, Kartoffeln), Reis (der). Only Kartoffel has a plural.
   - `tens` (new, 10, `pos: "other"`, as `teens`): null, einundzwanzig, `dreissig`, vierzig, `fuenfzig`, sechzig, siebzig, achtzig, neunzig, hundert. The rest is built from these, so no 22 to 29.
   - `clock` (new, 13): Uhr (die, Uhren, gloss "clock / o'clock"), Stunde (die, Stunden, gloss "hour"), Minute (die, Minuten), `halb` (`pos: "other"`), Viertel (das, plural "Viertel"), Tag (der, Tage), Woche (die, Wochen), Monat (der, Monate), Jahr (das, Jahre), `der-morgen` (lemma Morgen, der), Mittag (der), Abend (der, Abende), Nacht (die, Nächte). The `time` deck stays adverbs.
   - `jobs` (+10 feminine, user's answer): `lehrerin`, `aerztin`, `verkaeuferin`, `koechin`, `polizistin`, `baeckerin`, `ingenieurin`, `friseurin`, `fahrerin`, `pilotin`, all `die`, plural `-innen` (Lehrerinnen, Ärztinnen, ...). Glosses `teacher (female)`, `doctor (female)` and so on. The 10 masculine glosses are renamed `teacher (male)` and so on (user's answer), so each en-de card has one answer; those 10 reviewed words go back to `reviewed: false`, ids unchanged. `jobs` becomes 21 words.
5. **Gloss and id rules** are plan 17 decision 9 and 11: unique glosses per deck, a gloss and example on every word, no punctuation in a lemma, no existing id reused. Examples are drafted in the cycles; the user reviews them.
6. **Verb examples** (user's answer): the 12 `verbs` and 9 `movement` examples (all but `rennen`) are rewritten to use _ich_, _du_ or _er/sie_, and the stem-changing verbs show the changed form (`Er spricht Deutsch.`, `Er sieht das Haus.`, `Er fährt nach Hamburg.`, `Er läuft durch den Park.`, `Ich weiß es nicht.`). The new `verbs` words follow the same rule. This relaxes plan 17 decision 9 ("the example uses the lemma") for verbs only. Each rewritten word goes back to `reviewed: false`, so the user re-reviews it; ids stay, so stored progress is kept.
7. **Feminine forms are separate words** (user's answer), not merged into the masculine word. This relaxes "gendered pairs: one form only" for jobs; nationalities are unchanged.
8. **Review batches** (user reviews, I flip): A `basics`, `tens`, `clock`; B the additions to `questions`, `family`, `transport`, `jobs` (including the renamed glosses), `clothes`, `adjectives`, `food`; C `verbs` and `movement`. A global sign-off ("reviewed, continue") still gets one flip commit per batch. A rejected word is dropped. If review stalls, the branch stays open and A1 stays unreleased (plan 17 decision 13). Because a file holds both reviewed and unreviewed words only in B and C, flipping is `"reviewed": false` to `true` across the file, which touches only the new or rewritten words.
9. **Order:** `basics` is listed after `greetings`, `tens` after `teens`, `clock` after `time` in `order.A1.decks`, in the same commit as the deck (the seed test enforces it).
10. **Out of scope:** the review's lower-priority word list (all five words already exist), a grammar point or item for telling the time or building numbers, and any UI change.
11. **Per-cycle guards:** `npm run format`, `npm run lint`, `npm run check`, `npm test`, `npm run validate-content`; `npm run verify` in the first and last cycles and after each flip. Content cycles are guards, not red tests, as in plan 17: the validator and `seed.test.ts` can already fail.

12. **Main stays released while the branch is open** (plan 17 decision 12). Nothing is deployed from the branch: a build there drops the rewritten and new words until they are flipped.

## Cycles (one commit each, suite green at every commit)

Files are under `content/` unless noted.

1. **Un-release A1 (guard).** `levels.json`: `released` to `[]`, `order` kept. Run `npm run verify`.
2. **Deck `basics`.** `a1/words/basics.json` plus its `order.A1.decks` entry.
3. **Deck `tens`.** `a1/words/tens.json` plus its order entry.
4. **Deck `clock`.** `a1/words/clock.json` plus its order entry.
5. **Additions to existing decks, one commit each:** `family` (4), `transport` (1), `clothes` (1), `adjectives` (6), `food` (5), `questions` (1), `jobs` (Arbeit, the 10 feminine forms and the 10 renamed masculine glosses set to `reviewed: false`, 21 changes).
6. **Verbs.** Three commits: rewrite the 12 `verbs` examples (set those words `reviewed: false`); add the 8 new `verbs` words; rewrite the 9 `movement` examples (set `reviewed: false`).
7. **User review, batches A to C.** Each batch: the user reads it in dev (restart after new files) and sends corrections; "Fix batch X after review" (one commit, skipped when none); "Mark batch X reviewed" (one commit setting `reviewed: true`). I flip only on the user's message.
8. **Re-release A1 and final check (guard).** `levels.json`: `released` back to `["A1"]`, `order` kept. `npm run verify` exits 0, `npm run content-report` shows A1 368/368 words and 76/76 items reviewed, 15 points, released, and `npm run build` on the real `content/` succeeds and is served (`npx sirv build --single 200.html`) for a manual smoke test of a new deck, a study session showing the example and plural, and a rewritten verb. Record totals and results under "Final results" in Deviations.

## Tests touched by user-visible text

None change. `seed.test.ts` (every deck listed in the order), `virtual-content.test.ts`, `cli.test.ts` and `validate-content` must stay green at every commit; no test pins German text or word counts (grep of `src`, `e2e` and `scripts` in plans 17 and 18, re-checked for the new ids).

## Deviations
- The three batches were signed off together ("Reviewed, continue", no corrections), so each got one flip commit: A `53f624c`, B `7340b3f`, C `c9acebf`.
- Cycle 5 `jobs` also renamed the 10 masculine glosses to "(male)" and reset them to unreviewed, as decision 4 says; the flip commit for batch B covers them.
- New examples for the rewritten verbs use ich, du, er or sie; `ankommen` uses "Der Zug" (third person, not a pronoun).
- Final results: `npm run verify` passes (190 e2e, 356 unit). `content-report`: A1 368/368 words, 76/76 items reviewed, 15 points, released. `npm run build` on the real `content/` succeeds. The manual browser smoke test (`npx sirv build --single 200.html`) is the user's to do; I did not run it.
