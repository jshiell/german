# Plan 82: Reject content nobody can answer

## Problem

**The validator accepts content nobody can answer** (to-do item 20). Its examples, checked against
the code:

- **A distractor `"ist "` beside the accepted `"ist"`.** The distractor check compares the raw
  strings (`src/lib/content/schema.ts:144`), and a choice is marked by exact match after NFC only
  (`src/lib/marking/mark.ts:82-91`). The learner sees two buttons that look the same, one of them
  wrong.
- **A verb form with its pronoun (`"er geht"`).** `markForms` strips a leading `er`, `sie` or
  `es` from the answer and not from the accepted spellings (`src/lib/flashcards/typed.ts:49`,
  `:64-66`), so neither `geht` nor `er geht` is right. `present` and `past` are any non-empty
  string (`src/lib/content/schema.ts:15`, `:19-20`).
- **An article inside a noun's lemma or plural.** The card shows `das das Brot`
  (`src/lib/flashcards/cards.ts:15-16`), the plural `die die Brote` (`:58`), and the gender drill,
  which shows the lemma, gives the answer away (`src/lib/flashcards/gender.ts:16`).
- **A stray space in an accepted answer.** Typed marking already forgives it
  (`src/lib/marking/mark.ts:48-50`, `:62-64`); choice marking does not, but the button passes the
  same string back. It is untidy rather than unanswerable, and the same rule as the first point
  catches it.

No current content has any of these. A script over `content/`, `e2e/content/` and
`src/lib/content/fixtures/` on 2026-12-28 found no verb form with a pronoun, no article in a noun's
lemma or plural, and no untidy string outside grammar explanations, whose blank lines are
intended. No explanation has outer space or decomposed characters.

## Decisions

- **Where do the rules live?** In the schemas in `src/lib/content/schema.ts`, as the to-do item
  says, so the dev server and the build refuse the content too (`src/lib/content/load.ts`).
  - Not taken: the lint tier in `lint.ts`. No existing test would change, but the build skips that
    tier, so only `validate-content` would stop bad content.
- **Reject or repair untidy text?** Reject. The files stay the record of what is shown.
  - Not taken: trimming and normalising while parsing, which hides the mistake in the file.
- **What is tidy text?** Text that `normaliseAnswer` (`src/lib/marking/mark.ts:48-50`) leaves
  alone (trimmed, single ordinary spaces, NFC; it also rejects tabs, newlines and no-break
  spaces), with no invisible format character (`\p{Cf}`: soft hyphens, zero-width spaces and
  joiners). The first part is what marking compares. The second is needed because marking does not
  remove those characters, so one in an accepted answer cannot be typed.
- **Which strings?** Every one-line string that is shown or marked: a word's `lemma`, `plural`,
  `gloss`, `alternatives`, `example.de`, `example.en` and forms; an item's `sentence`,
  `translation`, `accepted`, `distractors`, `tiles` and `noun.word`; a point's `title`; a glossary
  `base` and `meaning`. A grammar `explanation` has paragraphs, so it only needs to be trimmed and
  NFC, with no format character. Ids, `topic` and glossary `form` already have their own rules.
- **What of the old trimming in the duplicate checks?** Remove it from the distractor repeat check
  (`schema.ts:151`, both the trim and the NFC step, so the key is the distractor itself) and the
  trim from the gloss check (`:90`). With tidy text required they do nothing but report one mistake
  twice. `nounInSentence` keeps its NFC step, or a decomposed `noun.word` would be reported twice.
  `bareForm` keeps its trim, as it also reads learners' answers.
- **Which pronouns?** `er`, `sie` and `es`, the ones marking strips, from one shared
  `LEADING_PRONOUN`. It moves to `src/lib/content/bare-form.ts`, beside `ARTICLE_PREFIX`. Only
  `present` and `past` are checked: `er hat gemacht` already fails the `hat`/`ist` rule.
  - Not taken: rejecting a pronoun after the auxiliary. It refuses correct German such as
    `hat es geschafft`, which marking handles. `hat er gemacht` would pass; accepted.
- **What counts as an article inside a lemma or plural?** A leading `der`, `die` or `das`, in any
  case, on a word that has an `article`.
  - Not taken: the word anywhere, which would reject phrase nouns such as `Tag der Arbeit`.
  - Not taken: words without an article, where a phrase such as `der Reihe nach` is correct.

## Cycles (one commit each, suite green at every commit)

0. **Commit this plan.**

1. **Untidy text is rejected.**
   Test (red, `src/lib/content/validate.test.ts`): a table with one row per string listed in
   Decisions, each giving an otherwise good word, point or glossary file one untidy value and
   expecting the tidy-text message at that path, so an older rule cannot satisfy a row. The rows
   between them use a leading space, a trailing space, a doubled space, a decomposed umlaut and a
   soft hyphen (the last two written as escapes). Two rows must use these values, as other rules
   already refuse the rest: `noun.word` is a decomposed `Mädchen` in a sentence that has the word,
   and `perfect` is `'ist gegangen '`. Two more rows for `explanation` (outer space, decomposed).
   Guard: an explanation with a blank line is accepted.
   Change: a shared tidy check in `schema.ts` built on `normaliseAnswer`, used for those fields.
   It sets no length: each field keeps its own `.min(1)`, and `alternatives` and `sentence` get
   none, as their own rules already report a blank. Remove the trims named in Decisions.
   Existing tests, changed because the behaviour they rely on is now refused:
   - "rejects distractors that differ only by surrounding whitespace" and "… composed against
     decomposed umlauts" (`validate.test.ts:352-355`): removed; the new table covers both.
   - "rejects a blank alternative" (`:550`): the value becomes `'das'`, still empty once the
     article is taken off, and tidy.
   - "treats glosses differing in case or surrounding whitespace as the same" (`:494-495`): it
     would now pass on the new rule instead of the duplicate check, so it becomes case only
     (`'BREAD'`).

2. **A verb form with its pronoun is rejected.**
   Test (red, `validate.test.ts`, beside `rejects forms %s`): `er geht` in `present` and
   `Sie ging` in `past` are errors at that path. Guard: `freut sich`, `hat sich gefreut` and
   `hat es geschafft` are accepted.
   Change: move `LEADING_PRONOUN` to `bare-form.ts`, import it in `typed.ts`, and add the rule to
   `present` and `past` in `schema.ts`.

3. **An article in a lemma or plural is rejected.**
   Test (red, `validate.test.ts`): a noun with lemma `das Brot` and one with plural `die Brote`
   are errors at `words.0.lemma` and `words.0.plural`, also when capitalised (`Das Brot`). Guard:
   a word without an `article` with lemma `die Verantwortung übernehmen`
   (`content/b2/words/fixed-phrases.json:111`) is accepted.
   Change: a refinement on `WordSchema` that tests the lower-cased text against `ARTICLE_PREFIX`.
   The constant stays case-sensitive, as `bareForm`, search and a test rely on that.

4. **Docs.** `docs/agents/content.md`: a new bullet for tidy text; extend the two bullets that
   already say forms are written without the pronoun (`:18`) and a plural is stored bare (`:19`)
   to say the validator rejects them, the lemma included. `docs/todo.md`: remove item 20 and its
   line in "Suggested order", and renumber that list.

## Tests touched by user-visible text

No app text changes. The new messages show only in validator output. The existing tests that
change are listed in cycle 1; a spike of the text rule on 2026-12-28 failed exactly the first
three of them, out of 1139.

## Deviations
