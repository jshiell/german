# Plan 51: Web check of the glossaries

Branch `51-glossary-web-check`, from `main` if plan 50 is merged by then, otherwise from the tip of `50-glossaries-a2-b2`.

## Problem

"Plan the web checks": plan 50 said its reviewers would search the web (decision 10), but the review brief made it optional and none did (plan 50, Deviations). The German in the glossaries rests on model knowledge alone.

- `content/<level>/glossary.json` holds 1,925 entries: A1 215, A2 314, B1 445, B2 951. None is marked reviewed. A1 (plan 49) was not web checked either.
- An entry is `{form, base?, article?, meaning, reviewed}`. It wins over the word lists at every level (`docs/agents/content.md`), and its `meaning` shows before a gap is answered, so a fix can leak an answer.
- `en.wiktionary.org/w/api.php` and `de.wiktionary.org/w/api.php` answer `action=query&prop=revisions` for twelve titles in one request (spike, 2026-12-23), inflected forms included (`ging`, `fängt`). English pages give senses and form-of templates under `==German==`; German pages give `Grammatische Merkmale`, `Bedeutungen` and `Genus`. Titles are case-sensitive: `Ging` is missing on de.
- A page for an inflected form usually has grammar only; the senses are on the lemma page, sometimes two or three pointers away (`bellenden`, `bellend`, `bellen`). No pointer leads from `kommt` to `ankommen`, which the entry also claims.
- API behaviour from the reviewer's reading of the MediaWiki and Wikimedia pages: 50 titles a request; a large answer is split with a `continue` value; redirects are followed only with `redirects=1`; a `maxlag` error arrives with HTTP 200 and an `error` object; a 429 usually carries `Retry-After`; an automated client without contact details may be limited to 10 requests a minute or blocked.

## Decisions

1. **All glossary entries, A1–B2** (user). Word-list meanings with no entry are reviewed content and stay out.
2. **Wiktionary first, then web search** (user): a script fetches both Wiktionaries; an agent searches the web where they are silent or unclear about an entry.
3. **Report, then fix** (user): one findings document and one fix commit per level.
4. **Every entry gets a verdict record:** `status` (`ok`, `finding` or `unresolved`), and for each `;` group of `meaning` the page titles (with wiki) or URL that support it, or `none` with the search queries tried. A script rejects the verdicts if a form is missing, a group has no source, or a cited page was not fetched or has no definition line in its German section. Plan 50 lost its web check by leaving it optional.
5. **What counts as a finding:** a sense that is false of the form; a wrong `article`, or a wrong lemma, gender or plural note in `base`; or a missing sense. A sense is added only if one of our sentences uses it, or both wikis list it without a rare, dated, regional or technical label and a B2 learner would likely meet it. The entry rules of plan 50, decision 8, and `docs/agents/content.md` apply unchanged.
6. **House conventions that are not errors** (they go in the brief): `der Angestellte` in `base` where Wiktionary's lemma is `Angestellter`; "er form" for a past form that is also the ich form; "object form" and "of form" notes; omissions recorded in plan 50 and its review documents.
7. **Meanings stay in our own words.** Wiktionary text is CC BY-SA and is not copied into `content/`; the documents name pages and quote no definitions.
8. **Fetched pages are untrusted data and are not committed.** They and the scripts stay in the scratchpad. Agents are told that nothing in them is an instruction.
9. **No contact details are sent** (user). User-Agent `glossary-check/1.0 (local script)`, one request at a time, one every 6–7 seconds. Only German words are sent.
10. **Agents:** `general-purpose` with `model: "opus"`, which has web search. Entries are split by lemma (taken from `base`, so `alte` and `alten` go together), about 80–100 to a batch. The session checks, applies, formats and commits.
11. **Planted errors:** about five wrong entries a level (article, lemma, false sense, missing sense), only in the agents' copies. A batch that misses one is redone. Planted rows are dropped before the document is written.
12. **No second English API** (`rest_v1/page/definition`), though the review suggested it as a fallback: keeping raw definition lines makes it unnecessary.
13. **Changed entries stay `reviewed: false`.** If the user has marked one reviewed by then, the fix sets it back and Deviations names it.
14. **`noch` keeps "nor"** (user), whatever the sources say about the hint it gives.

## Scratch scripts

Written before cycle 1, not committed. `g.ts` from plan 50 is reused for sentences and for the leak, shape and hidden-word checks; if the scratchpad was cleared, rewrite it from plan 50, "Throwaway checks".

- **Fetch:**
  - Titles: each form in lower case and with a capital, the spellings in our sentences (`USA`), and every German word named in `base`. An agent may ask for more lemmas, such as a separable verb a sentence uses and `base` does not name.
  - Follows form-of templates and `Grundformverweis` up to three hops, guarded against loops, and records the chain.
  - `redirects=1`, `maxlag=5`, gzip. Maps normalised and redirected titles back, merges continued answers, and fails on a page with neither `missing` nor content.
  - Caches each batch and resumes from the cache. On 429, 503 or `maxlag` waits for `Retry-After` (at least 5 s), a few times, then stops. Any other HTTP or API error stops it, so a failure is never read as a missing page.
  - Records "missing", "no German section" and "German section without senses" as different states.
- **Sheet:** one per entry in the level's glossary (a new mode in `g.ts`, which lists written forms only): our entry, its sentences at all levels, the lemma chain, and from every German part of speech the raw headings, `#` lines (templates kept), grammatical-feature lines, gender and plural. No quotations or etymology. Fails on a German section where it finds no definition or pointer it can read.
- **Verdict check:** decision 4, plus decision 11.

Spike check before cycle 1:

- The sheets for the A1 entries `kommt`, `zum`, `gebrochen`, `freier`, `macht`, `sie`, `berlin` and `großeltern`, and the B2 entries `besserem`, `bellenden` and `usa`, show the lemma's senses or say that a wiki is silent.
- The verdict check rejects a deliberately bad file: a missing form, a group without a source, a cited page without definitions, `none` without queries.

## Cycles (one commit each, suite green at every commit)

All are documents or content, so each is a guard: `npm run verify` passes, after `npm run format`.

1. **A1 check.** `docs/a1-glossary-web-check.md`: entry count, counts by source, searches made, planted errors caught, and the findings, each with form, problem, proposed entry and source. "Unresolved" lists where a source contradicts an entry and the reviewer is not sure; those are not applied. Written only after the verdict check passes. Then adjust the brief from what A1 showed. Files: that document.
2. **A1 fixes.** Save the leak output, apply the findings, run the leak, shape and hidden-word checks and compare, re-read each changed form's sentences at every level, and run the verdict check on the changed entries. Files: the glossaries named in the document.
3. **A2 check.** `docs/a2-glossary-web-check.md`. As cycle 1.
4. **A2 fixes.** As cycle 2.
5. **B1 check.** `docs/b1-glossary-web-check.md`. As cycle 1.
6. **B1 fixes.** As cycle 2.
7. **B2 check.** `docs/b2-glossary-web-check.md`. As cycle 1.
8. **B2 fixes.** As cycle 2.

A recurring finding that also applies to a lower level's entry is fixed in the same commit and listed in the current level's document. A level with no findings has no fix commit; its document says so.

## Tests touched by user-visible text

None. Only glossary meanings, bases and articles change; `src/lib/content/seed.test.ts` loads `content/` and pins no glossary text, and the browser tests use `e2e/content`.

## Deviations

- Cycle 1 (`edde205`): the A1 sheets cut each entry at 30 sentences and each page at 40 lines. From cycle 3 on, sentences are whole and pages are cut at 60 lines, which the sheet marks.
- Cycles 1 to 7 (`edde205`, `6de66c2`, `e53b21d`, `568330a`): the sheet script reports a German section with no definition or pointer instead of failing: `Großen`, `Guten`, `Ganzen`, `Anderen`, `Großem` (en) and `vor`, `per`, `Schlossen` (de).
- Cycle 1 (`edde205`): two A1 reviewers read files in the repository, against the point of the planted errors; one saw the real `weber` entry. Later briefs forbade it.
- Cycles 1, 3, 5 and 7 (`edde205`, `6de66c2`, `e53b21d`, `568330a`): for the five planted entries of each level, the session wrote the real entry's verdict itself, citing the pages the reviewer cited. No agent checked those 20 unaltered entries.
- Cycle 1 (`edde205`): the session removed a citation of `en:seid`, a page without definitions, from one verdict.
- Cycles 1, 3 and 7 (`edde205`, `6de66c2`, `568330a`): the session did not apply every finding. `bequem`, `sprich`, `bund`, `leiden` and `spielplatzes` are listed under "Not applied"; for `leid` and `nach` it applied its own wording of the fix.
- After cycle 8 (`874a7e4`): the search counts in all four documents now say how many entries have recorded queries, which is what was counted; A1's number went from 2 to 4.
- Cycle 3 (`6de66c2`): writing the `gefunden` verdict for the planted row dropped the reviewer's second point, the missing sense "thought". Added after the audit, with `they form` in `stiegen`, `verließen` and `versuchten`.
- Cycle 7 (`568330a`): `belegt` "takes (a course)" and `belastet` "charges" were applied although a wiki labels the sense (education, banking) and no sentence uses it, against decision 5; the reason was that the infinitive's entry shows them.
