# Plan 69: Verb forms trainer

## Problem

`docs/todo.md:23`: "Verb forms trainer. Drill _gehen – geht – ging – ist gegangen_. Words store no verb forms or auxiliary, so this needs a schema change and content for about 310 verbs; the irregular ones could come first."

What exists:

- A word has no verb forms; `WordSchema` is strict (`src/lib/content/schema.ts:15-50`). There are 313 words with `pos: verb` (A1 47, A2 85, B1 90, B2 91).
- A word gives two cards, `de-en` and `en-de`, all of one direction before the other (`src/lib/flashcards/cards.ts:12,41-44`). Queues, review, counts, suspend and the daily limit all work on cards, so a third card needs no new queue.
- The direction is a closed list in the stored record (`src/lib/progress/schema.ts:5`), so a third one changes the record shape: both version numbers move (`AGENTS.md`, "Two version numbers"). The export version is 2 (`src/lib/progress/schema.ts:57`), the database version 1 (`src/lib/progress/idb-store.ts:91`). The store opened at a lower version than the database gives `VersionError` (spike with `fake-indexeddb`).
- "I know this" marks every card of the word (`src/lib/flashcards/review.ts:101`).
- The build drops unreviewed words whole (`src/lib/content/reviewed.ts:5`); a released level may hold no unreviewed word (`src/lib/content/validate.ts:163-175`).
- `CardExercise.svelte` makes only a `de-en` front (after the answer is out, `:83-92`) and an `en-de` back (`:115-119`) clickable; any other direction shows both plain.
- Typed answers: `typedAvailable` is `en-de` only (`src/lib/flashcards/typed.ts:5-7`), and `AnswerForm.svelte` owns one box and the letter buttons.

## Decisions

Answered by the user while drafting:

| Question | Answer | Why |
| --- | --- | --- |
| How is it scheduled? | A third card per verb, direction `forms` | Reuses decks, review, limit and suspend |
| How is it answered? | As cards: Reveal and grade, or Typed with three boxes | Consistent, light on a phone |
| Which verbs? | Irregular only, all levels | Highest value, least content |
| How are forms reviewed? | Committed unreviewed; the build leaves them out until the user flips a flag | No unreviewed German ships, and the user checks at their own pace |
| "I know this"? | Separate: meaning cards mark each other, the forms card only itself | Knowing the meaning says nothing about the forms |
| When does a forms card appear? | After its deck's meaning cards | Simple and predictable |

Settled by me (override at approval):

- **Content shape:** `forms: { present, past, perfect, reviewed }` on a `verb` word. Each of the three is a non-empty list of accepted spellings, the first one shown (`hat gehangen` / `ist gehangen`).
- **Which spellings are listed:** only variants that are right for the entry's own gloss. `hängen` ("to hang (be hanging)") takes `hat gehangen`, not `hat gehängt`; `fahren` ("to go (by vehicle)") takes `ist gefahren` only; `fliegen`, `umziehen` (move house), `abbiegen` and `antreten` take `ist` only; `ziehen` (pull) takes `hat` only. `stehen`, `liegen`, `sitzen` and `hängen` show `hat` and also accept the southern `ist` (user, at review). `schwimmen` shows `ist`, then `hat`. `einwenden` takes `wandte ein` / `wendete ein` and `hat eingewandt` / `hat eingewendet`. `backen` takes `backt` / `bäckt` and `backte` (`buk` is dated).
- **What the forms are:** present and past of er/sie/es (`geht`, `ging`), perfect with its auxiliary (`ist gegangen`). A separable verb is written apart (`kommt an`), a reflexive one with `sich` (`zieht sich an`, `hat sich angezogen`), a preposition verb without its preposition.
- **Irregular** means strong, mixed, modal, `haben`, `sein`, `werden`, `wissen`, and prefixed verbs built on those. `möchten` gets none.
- **Preposition entries:** `denken an` gets none because `denken` has its own entry. `bestehen auf` and `sich ergeben aus` get none because `bestehen aus` and `sich ergeben` carry the same forms.
- **Card:** the front is the lemma under the cue "Verb forms (er/sie/es)", because the `de-en` card has the same front. The back is `geht · ging · ist gegangen`. Neither side is clickable: forms have no definitions, and no glossary work is added.
- **Typed marking:** each box is marked like other typed answers; a leading `er`, `sie` or `es` is ignored when it is a whole word (followed by a space, or the entire answer; after trimming, any case), and feedback shows the answer without it. Any wrong box makes the card Again, else Good. "I was right" covers the whole card. Feedback is one line per box.
- **Draft review flag:** unreviewed forms are allowed in a released level, as unreviewed glossary entries are. The word stays.
- **Enter in the boxes** (user, at review): Enter in a box before the last moves to the next box; Enter in the last box, or Check, submits. A blank box sent with Check is wrong, shown as "nothing".
- **Screen readers:** the cue describes Reveal and the three boxes together with the lemma.
- **German text:** the front and back of a forms card carry `lang="de"`.
- **Database upgrade:** version 2 rewrites no rows; the bump stops an older copy of the app opening a database that holds rows it would drop. In development, switching back to an older branch gives `VersionError`; delete the `german-progress` database.
- **Suspended list:** a forms card reads `gehen (verb forms)`.
- **e2e fixture:** a new B1 deck `verbs` with one verb, `e2e-gehen`. B1 has no e2e deck, so A1 and A2 counts do not move.
- **Out of scope:** regular verbs, an imperative or subjunctive, finding `ging` in the click-to-define dictionary.

## Verbs that get forms

Ids as in the content files.

- **A1:** essen, trinken, lesen, singen, gehen, fahren, kommen, fliegen, laufen, rennen, ankommen, abfahren, zurueckkommen, sehen, schreiben, sprechen, heissen, wissen, verstehen, sein, haben, nehmen, schlafen, muessen, moegen, koennen, anrufen, aufstehen
- **A2:** rufen, bitten, einladen, vorschlagen, abbiegen, abheben, vergessen, verlieren, beginnen, schliessen, bringen, denken, geben, finden, bleiben, kennen, helfen, treffen, tragen, lassen, gewinnen, bekommen, duerfen, wollen, sollen, werden, stehen, liegen, sitzen, haengen, schwimmen, anfangen, einsteigen, aussteigen, umziehen, umsteigen, gefallen, wehtun, sich-waschen, sich-anziehen
- **B1:** braten, backen, schneiden, herunterladen, beschreiben, vergleichen, verbinden, erfinden, ziehen, entstehen, anbieten, halten, steigen, geniessen, abschliessen, aufgeben, vorhaben, stattfinden, ausgeben, zurueckgeben, nachdenken, verschieben, sich-bewerben, sich-unterhalten, sich-streiten, sich-entscheiden, teilnehmen-an, bestehen-aus, vermeiden, empfehlen, verbieten, leihen, zunehmen, abnehmen, wachsen, sterben, gelingen
- **B2:** einwenden, vorangehen, abhaengen-von, hinweisen-auf, sich-beziehen-auf, leiden-unter, sich-ergeben, verschreiben, erschliessen, entlassen, anerkennen, unterlassen, uebernehmen, vorsehen, hervorrufen, sich-benehmen, nachgeben, antreten, abreissen, ueberwiegen, entsprechen, sich-unterscheiden, nachweisen, beweisen

## Cycles (one commit each, suite green at every commit)

1. **Schema.** `validate.test.ts`: a verb with `forms` is accepted; rejected (asserting the issue's `path`) on a non-verb, with an empty list, and when a `perfect` entry does not start with `hat ` or `ist `. Change: `forms` in `src/lib/content/schema.ts`.

2. **Drafts stay out of a build.** `reviewed.test.ts`: unreviewed `forms` are removed and the word kept; reviewed ones stay. Guard in `validate.test.ts`: a released level with unreviewed forms validates. File: `reviewed.ts`.

3. **Report.** `report.test.ts`: `forms` and `formsReviewed` per level. Files: `report.ts`, `scripts/content-report.ts`.

4. **Store version.** First search `src` and `e2e` for `schemaVersion`, `openDB(` and `indexedDB.open(`. Tests: `schema.test.ts`, a record with direction `forms` parses; `export.test.ts`, a version 2 backup imports as version 3, and a version 3 export holding a forms record is accepted; `store.contract.ts`, a forms record is saved and read back; `store.test.ts`, a version 1 database opens, keeps its rows and is then version 2; (the version 1 database is built by hand with `openDB(name, 1, { upgrade })`, the one place that keeps a version number); `e2e/settings.spec.ts`, a version 3 row in the import loop (`:417`). Change: `'forms'` in `DirectionSchema`, `CURRENT_SCHEMA_VERSION` 3, `MIGRATIONS[2]` returning the data unchanged, database version 2 with no row changes, and a new `src/lib/progress/export-samples/v3.json` holding the learner data of `export.test.ts:121-141` (older samples unchanged). `export.test.ts:143-153` reads one sample per version, so the sample lands in this commit. Write it first: the safety hook refuses shell commands that glob the sample files, and if it also refuses writing the new one, ask the user to create it. Existing pins to update: see "Tests touched".

5. **The card.** `cards.test.ts`: a verb with forms gives a third card, key `card:<id>:forms`, after all `en-de` cards, front the lemma, back the first of each list joined with `·`; a word without forms gives two. File: `cards.ts`.

6. **"I know this".** `review.test.ts`: from a meaning card only the two meaning cards are marked; from a forms card only that one. File: `flashcards/review.ts`.

7. **Show it.** Fixture `e2e/content/b1/words/verbs.json` (`e2e-gehen`, forms reviewed), listed under `B1.decks` in `e2e/content/levels.json`. e2e in new `e2e/verb-forms.spec.ts`: the third card of `/flashcards/b1-verbs/study` shows the cue and `gehen`; Reveal shows `geht · ging · ist gegangen`; grading saves. The two meaning cards show no cue. Change: the cue (`data-testid="cue"`, with an id) in `CardExercise.svelte`, Reveal taking `aria-describedby="card-cue card-front"` on a forms card (asserted with `toHaveAccessibleDescription`), and `lang="de"` on both sides; update the deck count in `vite-plugin.test.ts`.

8. **Mark three answers.** `typed.test.ts`: `markForms` returns one result per box, each with the answer to show; a leading `er`, `sie` or `es` is ignored (`Er geht`, surrounding spaces, and a bare `er` counting as blank; `sieht` and `erfindet` are correct and not cut); any accepted spelling passes; `ae` for `ä` is accepted with a note; the grade is Again if any box is wrong. File: `typed.ts`.

9. **Move the letter buttons** (refactor; guard: the existing typed-answer specs). Change: `src/lib/marking/LetterButtons.svelte`, used by `AnswerForm.svelte`.

10. **Several feedback lines** (refactor; guard: the existing typed-answer specs, no visible change). `CardExercise.svelte` holds a list of feedback lines and one card grade, in place of the single `{ result, answer, saved }` (`:34`) whose result Next grades (`:105`).

11. **Type the forms.** `typed.test.ts`: `typedAvailable` is true for `forms`; retitle "is offered on English to German cards only" (`:66`). e2e in `verb-forms.spec.ts`: with Typed ticked, the forms card shows boxes "Present (er/sie/es)", "Past" and "Perfect", each described by the cue and lemma; letter buttons insert into the box last focused; a wrong box shows its own feedback line, saves nothing and offers "I was right"; all right saves Good; a forms card that comes straight back starts with three empty boxes; a forms card can be typed in `/review` (set up with `page.clock`: study all three `b1-verbs` cards, move the clock on, and pick the forms card by its cue). Specs scope the repeated test ids (`feedback`, `typed`, `expected`) to one line. Change: new `src/lib/flashcards/FormsAnswerForm.svelte`; `typed.ts`; `Feedback.svelte` takes an optional `label`; `CardExercise.svelte` renders it, with its typed answers and their reset in `next()` covering three boxes.

12. **Keyboard.** `keyboard.spec.ts`: the first box is focused on arrival; Enter in the first and second boxes moves to the next and saves nothing; a letter button returns focus to the box last used; Enter in the third submits; then Next is focused. Red: Enter in the first and second boxes, and first-box focus unless cycle 11 already gives it. Guards: the letter button, Enter in the third box (native submit) and Next focused (`focusOnMount`). Change: Enter handling and focus in `FormsAnswerForm.svelte`.

13. **Suspended list.** e2e: a suspended forms card reads `gehen (verb forms)`. File: `src/routes/flashcards/[deck]/+page.svelte`.

14. **Guards: accessibility and layout.** `a11y.spec.ts`: the revealed forms card, the three boxes and the wrong feedback, light and dark. `layout.spec.ts`: boxes and buttons are tap targets and nothing leaves the viewport at 320px. Fix only what these fail on.

15–18. **Content, one level each** (A1, A2, B1, B2). Test: an `it.each` in `seed.test.ts` over the levels done so far: exactly the ids listed above have `forms`. Each commit adds its level and the forms, all `reviewed: false`. `npm run validate-content` must pass.

19. **Docs** (no test). `README.md` (verb forms cards, three boxes; flipping `reviewed` raises the "x of N cards started" totals, and the home Study link goes back to decks already finished); `docs/agents/content.md` (the `forms` field, what the three hold, the draft flag); `study.md` ("I know this" and the third card); `ui.md` (`LetterButtons.svelte` and the forms boxes); remove item 6 from `docs/todo.md`; in `docs/manual-checks.md`: review the German forms of each level and flip `reviewed` (`npm run content-report` shows what is left); on a phone, type the three forms with the letter buttons.

## Tests touched by user-visible text

New strings: "Verb forms (er/sie/es)", "Present (er/sie/es)", "Past", "Perfect", "(verb forms)". Existing strings are unchanged.

Existing tests that pin the old versions or counts and change with them:

- `src/lib/progress/export.test.ts:10` (valid export at version 2), `:26-32` (local `migrations` map, needs `2: MIGRATIONS[2]!`) and `:48` (3 as "above the current one", becomes `CURRENT_SCHEMA_VERSION + 1`) — cycle 4.
- `src/lib/progress/store.contract.ts:119` (exported version 2) — cycle 4.
- `src/lib/progress/store.test.ts:43,87,154,170` (`openDB(name, 1)`, which would throw `VersionError`; open with no version) and `:222,247` (`openDB(name, 2)`, meant to force `VersionError`; use 99) — cycle 4.
- `e2e/settings.spec.ts:88` (exported version 2) — cycle 4.
- `src/lib/flashcards/typed.test.ts:66` (title says English to German only) — cycle 11.
- `src/lib/content/report.test.ts:56,70` (exact report objects) — cycle 3.
- `src/lib/content/vite-plugin.test.ts` (two decks in the e2e tree) — cycle 7.

## Deviations

- `19f2506`: `anerkennen` also accepts the unseparated `anerkennt` and `anerkannte`, shown after `erkennt an` and `erkannte an`, although the Decisions write separable verbs apart. Both are in use, if rarer; check them when reviewing B2.
