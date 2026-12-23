# B1 glossary web check

Check of every entry in `content/b1/glossary.json` against the English and German Wiktionary, with web search where they were silent, on 2026-12-23. Five reviewers, each with a sheet of entries, their sentences at all levels and the fetched pages. No content has been changed.

## Counts

- Entries checked: 445.
- Sources: both Wiktionaries only 422, English only 2, German only 3, with a web page besides or instead 18.
- Findings to apply: 12. Not applied: 0. Unresolved: 0.
- Entries with recorded search queries: 11, with further dictionary pages opened directly (DWDS, PONS, Langenscheidt, Wiktionary).
- Planted errors: 5 of 5 caught (wrong article, wrong lemma, two false senses, one missing sense).

## Findings

Each row gives the whole entry. A source `en:x` or `de:x` is the page x on that Wiktionary.

| Form | Problem | Entry | Sources |
| --- | --- | --- | --- |
| `fiel` | Two sentences use the separable verb schwerfallen (fiel ihr schwer); its sense is shown but base names only ausfallen. | `"base": "fallen, past, ich and er form; also ausfallen and schwerfallen, separated part", "meaning": "fell, dropped; was (hard, easy); was cancelled, failed; turned out"` | `en:fallen`, `de:fallen`, <https://en.wiktionary.org/wiki/schwerfallen>, <https://de.wiktionary.org/wiki/schwerfallen>, `en:ausfallen`, `de:ausfallen` |
| `funktioniert` | The form is also the past participle (hat funktioniert), which the entry leaves out although comparable entries such as entwickelt and erreicht show it. | `"base": "funktionieren, er and ihr form; also past participle", "meaning": "works, functions; worked, functioned"` | `en:funktionieren`, `de:funktionieren` |
| `hält` | The entry for halte shows giving a talk and considering, but this form of the same verb leaves out both common senses (hält einen Vortrag, hält ihn für klug). | `"base": "halten, er form", "meaning": "lasts; holds, keeps; stops; gives (a talk); considers"` | `en:halten`, `de:halten` |
| `hielt` | The entry for halte shows giving a talk and considering, but this past form of the same verb leaves out both common senses (hielt eine Rede, hielt ihn für klug). | `"base": "halten, past, ich and er form", "meaning": "stopped; held, kept; lasted; gave (a talk); considered"` | `en:halten`, `de:halten` |
| `schlug` | Our sentence uses the separable verb einschlagen (lightning striking a tree), which base does not name; the meaning already covers it. | `"base": "schlagen, past, er form; also einschlagen, separated part", "meaning": "struck, hit, beat"` | `en:schlagen`, `de:schlagen`, <https://en.wiktionary.org/wiki/einschlagen>, <https://de.wiktionary.org/wiki/einschlagen> |
| `schließt` | The sense of drawing a conclusion or ending something is missing, though both Wiktionaries list it without a label and the sibling form geschlossen shows it. | `"base": "schließen, er and ihr form; also abschließen, separated part", "meaning": "closes, shuts; close, shut; locks; concludes"` | `en:schließen`, `de:schließen`, `en:abschließen`, `de:abschließen` |
| `gestiegen` | The sense of boarding or leaving a vehicle is missing, though both Wiktionaries list it without a label and the sibling form steigt shows it. | `"base": "steigen, past participle", "meaning": "risen, gone up, increased; climbed; got (on or off)"` | `en:gestiegen`, `en:steigen`, `de:steigen` |
| `teil` | Our sentence with the separable verb teilnehmen uses the sense of participating, which base names but meaning does not show. | `"base": "der Teil; also part of teilnehmen", "meaning": "part, share, portion; take part"` | `en:Teil`, `de:Teil`, `en:teilnehmen`, `de:teilnehmen` |
| `verlief` | The everyday reflexive use for losing one's way is missing, though both Wiktionaries list it without a restricting label. | `"base": "verlaufen, past, er form; also sich verlaufen", "meaning": "went, proceeded; ran (of a route); got lost"` | `en:verlaufen`, `de:verlaufen` |
| `verletzt` | The common use with rules, laws and rights is missing, though both Wiktionaries list it without a restricting label. | `"base": "verletzen, past participle; also er and ihr form; also as an adjective", "meaning": "injured, hurt; injures, hurts; violated, violates (a rule or right)"` | `en:verletzt`, `de:verletzt`, `en:verletzen`, `de:verletzen` |
| `verstehst` | The everyday reflexive use for being on good terms with someone is missing, though both Wiktionaries list it without a restricting label. | `"base": "verstehen, du form; also sich verstehen", "meaning": "understand; get along"` | `en:verstehen`, `de:verstehen` |
| `wuchs` | The sentence about the deficit uses the separable verb anwachsen (particle at the end), which base does not name and whose sense of increasing is not shown. | `"base": "wachsen, past, er form; also anwachsen, separated part", "meaning": "grew; increased"` | `en:wachsen`, `de:wachsen`, <https://en.wiktionary.org/wiki/anwachsen>, <https://de.wiktionary.org/wiki/anwachsen> |

## Not applied

None.

## Unresolved

None.
