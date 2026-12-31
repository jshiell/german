# Plan 102: English in gap hints is marked English

## Problem

Todo item 54: a gap sentence is marked `lang="de"` as a whole, so a screen reader reads a hint such
as "(the)" with the German voice. The data does not say which language a hint is in.

- `src/lib/grammar/GapExercise.svelte:95`–`:103` and `:124`–`:132` draw the filled and the asked
  sentence with `GermanText`, `lang="de"`. The bracketed hint is plain text inside it:
  `splitWords` only keeps its words from being clickable (`src/lib/glossary/words.ts:8`, `:12`–`:24`).
- This was deliberate so far: `docs/agents/ui.md:34` says "A gap sentence is the exception: it is
  marked whole, English hint included."
- Of 692 gap sentences in `content/`, 526 have a hint: always one, at the end (counted with a
  script). The 255 distinct hints mix the languages, often inside one: "kommen, past", "Sie,
  formal", "abschließen, with zu", "da + preposition", "a form of der, die or das". So the language
  cannot be decided per sentence or per hint.
- Ignoring case, they use 255 distinct words. Only "in" is used as both English ("in front of")
  and German ("in + das"). Every capitalised hint word is German.
- The typed answer box takes focus and names the sentence as its description
  (`src/lib/marking/AnswerForm.svelte:35`–`:36`).
- The speak button is unaffected: `spokenText` removes the hint (`src/lib/grammar/gap.ts:35`–`:38`).

## Decisions

1. **Where is the language recorded?** Two word lists in code, `src/lib/glossary/cue.ts`: the
   English words and the German words that hints use. No sentence changes, and a new hint made of
   known words needs nothing. Rejected: markup inside the sentence, such as `(kommen, {past})`
   (hundreds of items to edit, and every place that reads a sentence must strip it); a per-item
   field (cannot say which part of "kommen, past" is English); dropping `lang="de"` from gap
   sentences (the German sentence would be read in English).
2. **How is mixed text split?** English words share one `<span lang="en">`, punctuation between
   them included ("since / for"), unless a German word or a "+" stands between them. The paragraph
   stays `lang="de"`.
3. **What about "in"?** It is in both lists. A word in both is German where its comma-separated part
   of the hint contains "+" ("in + das"), else English ("in front of").
4. **How are words compared?** As written, so the noun in "(Hand)" or "(der Film)" is not taken
   for the English "hand" or "film". The German list holds words as written, "Sie" and "sie" both.
   A lower-case German word that is also a listed English word ("so", "man", "formal") is still
   taken as English.
5. **What happens to a word in neither list?** It stays German, as today, and
   `npm run validate-content` rejects it. The dev server and the build skip that check, as they do
   the other lint rules.
6. **Grammar terms?** "Konjunktiv", "Partizip" and their "I" and "II" are German. "accusative",
   "past" and the like are English.
7. **Wider scope?** Gap hints only. German inside English text is item 55.
8. **What about the description of the answer box?** A description is a flat string, so the hint
   likely keeps one voice when the answer box or options are announced (unverified on a real
   screen reader). Accepted: the fix covers reading the sentence and the filled sentence.
   Rejected: dropping `aria-describedby`, which would take the sentence away from the focused box.

## Cycles (one commit each, suite green at every commit)

1. **`splitWords` marks English runs.** Failing unit tests in `src/lib/glossary/words.test.ts`:
   with `gap: true`, the segments with `lang: 'en'` of "(kommen, past)" are "past"; of "(in the)"
   "in the"; of "(since / for)" "since / for"; of "(da + preposition)" "preposition"; of "(a form
   of der, die or das)" "a form of" and "or"; of "(der Film)" none; of "(the film)" "the film";
   the segments still join to the text; without `gap` none is marked. Change: new `cue.ts` holding
   the English list, the `WORD` and `CUE` patterns (moved from `words.ts`, so neither file imports
   the other both ways; update the import at `src/lib/grammar/gap.ts:3`) and a function that
   splits a hint into English and other runs; `splitWords` emits those runs with `lang: 'en'` on
   the English ones. Update the comment on `CUE` (`words.ts:7`).

   The English list: a, accusative, action, after, against, ago, already, although, and, are,
   article, as, at, because, before, behind, both, by, child, claims, clause, closed, dative,
   despite, doctor, doing, during, every, film, for, form, formal, front, genitive, give, hand,
   help, house, if, in, is, it, last, lives, main, man, missing, neither, neuter, nevertheless,
   next, no, nor, not, now, of, on, one, or, other, others, past, people, plural, polite,
   possibility, preposition, present, presumption, probability, purpose, report, say, simple,
   since, singular, so, sold, someone, soon, state, storm, strong, subject, than, thanks, that,
   the, there, this, time, to, topic, under, unreal, until, verb, view, what, whenever, where,
   whether, which, while, why, with, within, without, woman, word, workers.
2. **"in" next to "+" is German.** Failing unit test: "(in + dem)" has no English segment. Guard:
   "(in the)" still has "in the". Change: the "+" rule in `cue.ts`.
3. **Draw the spans.** Failing e2e test in `e2e/lang.spec.ts`: in `/grammar/e2e-cue/practice` the
   sentence, and after answering the filled sentence, hold exactly one `[lang="en"]`, with the
   text "present"; the sentence's `textContent`, trimmed at the ends, is exactly
   "Ich ___ ein Buch. (lesen, present)", so no space is added. Change:
   `e2e/content/b1/grammar/e2e-cue.json` hint becomes "(lesen, present)"; `GermanText.svelte`
   wraps English segments in `<span lang="en">`, and its `gap` comment (`:25`) says the hint is
   not clickable rather than "left plain". Replace the sentence about the exception in
   `docs/agents/ui.md:34`, and say there that a description keeps one voice.
4. **Reject an unlisted hint word.** Failing test in `src/lib/content/lint.test.ts`: a gap item
   with "(sein, blorp)" gives the error `hint word "blorp" is in neither list in
   src/lib/glossary/cue.ts` at its file and item. Guard: "(sein)" gives none. Change: the German
   list in `cue.ts` (every other word the hints use, as written, plus "in") and a function there
   returning a sentence's unlisted hint words; a rule in `src/lib/content/lint.ts` over `typed`
   and `choice` sentences that calls it. `npm test` and `npm run validate-content` then check that
   the lists cover all of `content/`. Add to `docs/agents/content.md` that a new word in a hint
   goes into a list in `cue.ts`, and that a lower-case German word already listed as English
   passes unnoticed. Same commit: remove item 54 from `docs/todo.md`, and add a "Gap hints (plan
   102)" entry to `docs/manual-checks.md`: with a phone's screen reader, on a gap whose hint mixes
   the languages, read the sentence and the filled sentence; expected, German words in a German
   voice and English words in an English one. Also note, not as a pass condition, how the hint
   sounds when the answer box or options are announced.

## Tests touched by user-visible text

The visible text of no app screen changes.

- The e2e fixture hint changes from "(lesen)" to "(lesen, present)". No spec asserts that sentence:
  `e2e/speech.spec.ts:173`–`:184` opens `e2e-cue` and asserts only the spoken text, which has no
  hint.
- `src/lib/glossary/words.test.ts` compares words and joined text, not whole segments, so splitting
  a hint into more segments leaves it as it is.
- The fixtures of `src/lib/content/lint.test.ts` use the hint "(sein)" (`:188`), which must be in
  the German list.

## Deviations
