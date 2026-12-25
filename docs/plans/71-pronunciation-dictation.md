# Plan 71: Pronunciation and dictation

## Problem

Line numbers are from before plan 69, which also extends `typedAvailable` to forms cards.

`docs/todo.md:25`: "Pronunciation and dictation. Browser speech could read words and examples aloud with no audio files. Unverified: voice quality and offline support, which are likely to vary by device. Reverses the roadmap's "no audio" decision for v1."

What exists:

- Nothing speaks. The roadmap lists audio as out of v1 (`docs/plans/1-german-review-site.md:42`); `README.md:3` and `AGENTS.md:3` call the site text-only.
- A card shows its German word as `front` (`de-en`) or `back` (`en-de`), and the example once the answer is out (`src/lib/flashcards/CardExercise.svelte`, snippet `details`).
- A grammar answer shows the completed sentence through `fillGap` (`src/lib/grammar/GapExercise.svelte`, `data-testid="filled"`), which keeps the bracketed cue (`src/lib/grammar/gap.ts:29-31`). Cues are one per sentence, at the end (351 sentences on 2026-12-25). The page is `lang="en"` (`src/app.html:2`).
- Typed answers: `typedAvailable` is `en-de` (`src/lib/flashcards/typed.ts:5-7`); `markTyped` also accepts a word's `alternatives` (`typed.ts:13-21`). The `typed` choice is held by the two study pages (`src/routes/flashcards/[deck]/study/+page.svelte:24`, `src/routes/review/+page.svelte:25`).
- Web Speech API (MDN): `speechSynthesis.getVoices()` lists voices, `voiceschanged` fires when the list changes, and `SpeechSynthesisVoice.localService` says whether a voice runs on the device.

Unverified assumptions, all left to manual checks: the voice list may be empty until `voiceschanged`; on-device voices work offline; some platforms report `de_DE` for `de-DE`. That the Playwright Chromium has no German voice is checked in cycle 3.

## Decisions

Answered by the user while drafting:

| Question | Answer | Why |
| --- | --- | --- |
| How does dictation work? | A "Listen" tickbox on English-to-German cards | No storage or version change |
| What can be read aloud? | A card's German word and example, and the completed grammar sentence | Where German is studied |
| Autoplay? | No, buttons only | Never makes noise unasked |
| Which voices? | On-device German first, online if that is all there is | Private and offline where possible, never silent without need |
| Show the English meaning in Listen mode? | Yes | Tells apart words that sound alike |

Settled by me (override at approval):

- **Order:** implement after plan 69, which restructures `CardExercise.svelte`.
- **No German voice:** no speech buttons and no Listen box. One derived value (ticked, available and a voice exists) decides the box, the button and the marker, so a voice that disappears leaves no box without a button.
- **Voice choice:** language `de` or `de-…`/`de_…`; on-device before online, then `de-DE` before other variants, then list order.
- **Language of the utterance:** always set from the chosen voice, `_` changed to `-`. Without it the page's `en` applies, and Chrome on Android passes only the utterance's language to the engine (reviewer's reading of Chromium's `tts_android.cc`).
- **Known limits:** Chrome on Android reports every voice as on-device, so the preference does nothing there (same source). An online-only voice with no network probably says nothing; no error handling is added.
- **What is spoken:** the word itself (`spokenWord(word)` in `cards.ts`; what a card shows is unchanged), never a card's `front` or `back`, so a forms card speaks its lemma and not its forms. A noun has its article; `...` is replaced by a comma; a grammar sentence loses its bracketed cue (the `CUE` pattern of `src/lib/glossary/words.ts:8`).
- **Buttons:** "Hear word", "Hear example", "Hear sentence". "Hear word" shows before the answer where the German word is on screen (`de-en` and forms cards), otherwise only after. They sit after the definition line and before Next, never between a text and its definition, and outside the `role="status"` region. A press keeps the focus where it was.
- **Stopping** (user, at review): a new press, Next, a grade, Suspend and leaving the exercise stop what is being said. Cancel only when something is speaking or pending, with no `setTimeout`.
- **Older browsers:** read the voices at once and subscribe with `addEventListener?.`, so a browser without `voiceschanged` does not throw; remove the listener on unmount.
- **Listen marking:** the word that was spoken, with or without its article. An alternative counts only if it matches the lemma once spaces and punctuation are ignored (user, at review): `so dass` for `sodass`, not `das Team` for `die Mannschaft`. "I was right" works as for typed answers.
- **Listen and Typed:** Listen shows the answer box whether or not Typed is ticked; unticking it goes back to the Typed choice. The choice lasts for the study screen, like Typed, and is not stored. Only `en-de` cards get it.
- **Settings:** none.
- **Out of scope:** speech in the definition line, the gender drill and word-order tiles; speech recognition; audio files.

## Cycles (one commit each, suite green at every commit)

1. **Pick a voice.** `src/lib/speech/voice.test.ts`: no German voice gives none; on-device beats online; `de-DE` beats `de-AT`; `de_DE` counts; an online German voice is used when it is the only one. Change: `pickGermanVoice` in `src/lib/speech/voice.ts`.

2. **What is spoken for a word.** `cards.test.ts`: `spokenWord` gives `das Brot` for the noun and `entweder, oder` for `entweder ... oder`. Change: `spokenWord` in `cards.ts`.

3. **Hear a word.** First check that the test browser has no German voice: read `getVoices()`, wait for `voiceschanged` or two seconds, and read again, since the first list may be empty. If it has one, existing specs need a stub with no voices. A stub in `e2e/speech.ts`, installed by `addInitScript` with `Object.defineProperty(window, 'speechSynthesis', …)` and replacing `SpeechSynthesisUtterance` too, recording text, voice, `lang` and cancels, with `speaking`, `pending`, the two listener methods and voices settable after load. `e2e/speech.spec.ts`: on a `de-en` card "Hear word" speaks `das Brot` with the German voice and `lang` `de-DE`; on an `en-de` card it shows only after the answer; on a forms card it speaks the lemma. Change: `src/lib/speech/german-voice.svelte.ts`, `src/lib/speech/SpeakButton.svelte`, `CardExercise.svelte`, passing `spokenWord(card.word)`. The store subscribes with `addEventListener` without `?.` here, so cycle 4 has a failing test. The same commit adds `docs/agents/ui.md` notes on the stub and `SpeakButton.svelte`, and the `src/lib/speech/` row of the area table in `AGENTS.md`.

4. **Voices late or missing.** `speech.spec.ts`: a voice that arrives after load adds the button (red if cycle 3 reads once); no German voice, no button (guard); no `addEventListener` on the stub, no error. Change: `german-voice.svelte.ts`.

5. **Hear an example.** `speech.spec.ts`: "Hear example" shows once the answer is out and speaks the German example. Change: `CardExercise.svelte`.

6. **Stop speaking.** `speech.spec.ts`: a second press, a grade, Next, Suspend and leaving through "Back to home" (a full page load would reset the stub) each cancel while something is speaking; nothing is cancelled when idle. Change: `german-voice.svelte.ts`; `CardExercise.svelte` stops in `next()`, which also covers "I was right" and "I know this", and on unmount.

7. **Text of a sentence.** `gap.test.ts`: `spokenText` returns the filled sentence without its trailing cue, and an order item's sentence whole. Change: `spokenText` in `gap.ts`; `words.ts` exports `CUE`.

8. **Hear a sentence.** A new B1 fixture point `e2e/content/b1/grammar/e2e-cue.json`, listed after `e2e-order` in `e2e/content/levels.json`, with one typed item that has a cue (no existing fixture sentence has one); the count in `vite-plugin.test.ts:38` goes to 4. `speech.spec.ts`: after its answer "Hear sentence" speaks the completed sentence without the cue; no button before the answer; Next cancels. Change: `GapExercise.svelte`, stopping in `next()` and on unmount.

9. **What Listen marks.** `typed.test.ts`: `listenAvailable` is true for `en-de` only; `markHeard` accepts the lemma with or without its article, `so dass` for `sodass` and `entweder oder` for `entweder ... oder`, and rejects `das Team` for `die Mannschaft`. Change: `typed.ts`.

10. **Listen mode.** `speech.spec.ts`: with "Listen" ticked, the card shows the English meaning, "Hear word" and the answer box; nothing is spoken until pressed; a right answer saves Good on the `en-de` key; a wrong one shows feedback and "I was right"; with no German voice there is no box; a voice that disappears while "Listen" is ticked removes the box and the answer field. Change: `CardExercise.svelte` takes a bindable `listen`; both study pages pass it.

11. **The tick lasts.** `speech.spec.ts`: it holds on the next `en-de` card, unticking restores the Typed choice, and it works in `/review`. Change: the two study pages (guard for whatever cycle 10 covers).

12. **Keyboard.** `speech.spec.ts`, with Typed off: tick Listen by keyboard and the answer box takes focus; reach "Hear word" with Shift+Tab and press it; pressing it by mouse leaves focus in the box; Enter checks, then Next is focused. Red is the focus kept on a mouse press; the rest are guards. Change: `SpeakButton.svelte`.

13. **Guards: accessibility and layout.** With the stub, `a11y.spec.ts`: cards and grammar feedback with speech buttons, and Listen mode, light and dark. `layout.spec.ts`: buttons and the Listen box are tap targets and nothing leaves the viewport at 320px. Fix only what these fail on.

14. **Docs** (no test). `README.md`: the first line (no longer text-only), how to use the buttons and Listen under usage, `speech` in the list of `src/lib` folders, and a note beside "runs entirely in the browser" that an online voice sends the text to its vendor. `AGENTS.md:3` (no longer text-only); `docs/agents/study.md` (Listen mode and its marking); remove item 8 from `docs/todo.md`; in `docs/manual-checks.md`: on a phone and a desktop, each button speaks German with a German voice; in flight mode it still speaks, or note which voice does not; a device with no German voice shows no buttons; iOS speaks on the first tap; two quick presses in Firefox are both heard or the second is.

## Tests touched by user-visible text

New strings are "Hear word", "Hear example", "Hear sentence" and "Listen". Existing specs run without the stub and so should see none of them (checked in cycle 3). One existing test changes: `src/lib/content/vite-plugin.test.ts:38`, the fixture point count (cycle 8).

## Deviations
