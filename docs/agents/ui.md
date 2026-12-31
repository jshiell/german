# UI

## Dashboard

- Home reloads on every `visibilitychange`, so a page left open does not keep yesterday’s counts and streak.
- The home page adds no `<li>`: `home.spec.ts` asserts the level list. Its study, practise and review link names must not contain "Flashcards", "Grammar" or "Settings", which that spec finds by substring.
- The level row is the picker: outlined buttons in the `<li>`s, the stored one `aria-pressed`, bold, underlined and thicker-edged, not filled, since filled on home means waiting to study. They are disabled until storage is read. A choice saves and reloads, and asks the browser to keep the data, as Settings does. Pressing the chosen level saves nothing, so it cannot override a newer choice from another device.
- With no level stored, a line under the row says how to start. It links nowhere.
- The streak sits muted above the panel, which holds only the two progress lines and is absent with no level stored; the links sit outside it. The review link follows the panel, and the weak spots link, which counts every level, follows the review link; with no level stored both follow the streak.
- Pending study is highlighted: a progress line with something to study takes `.pending`, and so do the study, practise and review links, which are then filled. The weak spots link stays plain, as that practice saves nothing.
- With a level chosen and nothing to study, practise or review, home offers one "Study more" button after the links. It grants and names only the kinds that have more to give, and is outlined, not filled.
- The forecast of coming reviews sits below the home links, in its own block, so that it does not push them down. Like the review link, it counts every level. Its heading is bold over a thicker line than the ones between rows, and a day with nothing due is muted.
- The gender drill logs each noun’s first answer in a run under a `gender:` key, so a drill day counts towards the streak.
- Days follow the device's current time zone, so travel can merge or split days. This is a documented limit, not a bug to fix.

## Deck and grammar lists

- `src/lib/WithProgress.svelte` reads saved progress for a list page, and reads it again on a sync merge and on `visibilitychange`. What depends on it is drawn once the first read ended; if that failed, it says why and is drawn without progress.
- The grammar list’s practise link is filled when mixed practice has a point queued.
- A deck tile has a muted second line (`deckNote`) once one of its cards is started. The link wraps title and note in one `span`, as `.tiles a` is a flex box.
- A grammar tile has the same kind of line (`pointNote`): “Due”, else “Learned”, else “Started”.

## Pages

- The root layout keys each page on the address path, because Kit reuses a page when only its parameters change. A page may therefore build its state once from `data`; keep the key.
- A page that needs the stored level wraps its content in `WithLevel.svelte`. Show a caught error with `errorMessage()`.

## Definitions

- German sentences render through `GermanText.svelte`: each word with a definition is a button, and one line under the sentence shows it. It closes when the text changes or stops being clickable.
- Nothing that could give an answer away is clickable: card and gender drill prompts before the answer, and the bracketed cue of a gap sentence. Before a gap is answered a definition gives the meaning only, without article, base form, plural tag or any bracketed note naming a case. A word-list gloss can still name a gender or an answer in other words.
- English text, grammar explanations, the `role="status"` region, choice options, gender buttons, the gender drill’s ending pattern, deck titles and the Suspended list stay plain (no word lookup). The pattern line is inside the status region, so it is announced with the verdict.
- The definition line uses `aria-live="polite"`, not `role="status"`: specs find the one status region by role.
- The page is `lang="en"`, so German shown or typed during study and the gender drill carries `lang="de"`: card faces, gap sentences, options, word tiles, the answer box and answers quoted in feedback. Put it on the smallest element that holds only German. A gap sentence is marked whole, and `GermanText` marks the English of its hint `lang="en"` inside it (word lists in `src/lib/glossary/cue.ts`). A description named by `aria-describedby` is a flat string, so the hint likely keeps one voice when the answer box or options are announced (unverified on a real screen reader). German inside English text is marked on its own: explanations, definition lines and the gender note are drawn as runs through `src/lib/glossary/Runs.svelte`, and a suspended card’s German front has its own `lang="de"` span.

## Feedback

- Feedback has three looks, each a tinted background and an edge colour: right (`.right`), slightly wrong (`.close`: accepted with a note, or a near miss) and wrong (`.wrong`). The words always tell them apart too: “Correct”, “Correct, written with …”, “Wrong, but nearly.” or “Wrong.”. The gender drill has only right and wrong.
- A grammar explanation is folded under “Explanation”: closed after a right answer, open after a wrong one.

## Speech

- German is read aloud only on a button press, through `germanSpeech()` in `src/lib/speech/german-voice.svelte.ts`. `SpeakButton.svelte` renders nothing without a German voice.
- The test browser has no voices at all, so only specs that call `stubSpeech` (`e2e/speech.ts`) see speech buttons. A full page load starts the stub’s record over.

## Styling

- Colour tokens are hex values, so computed colours come out as RGB, which `layout.spec.ts` relies on.
- `layout.spec.ts` pins a centred column of at most 40rem, no sideways scroll at 375, 768 and 1280px, controls inside the viewport at 320px, and a solid, offset focus outline of at least 2px.
- `.miss` and the stored level are underlined, so colour is not the only signal.
- One global stylesheet, `src/app.css`: no framework, web fonts or images on pages, and no theme toggle.
- Never put `overflow-x: hidden` on `html`, `body` or `main`: it would hide the overflow `layout.spec.ts` looks for.
- Controls are at least 44px high (inline word buttons excepted) and prompts at least 24px. Inputs keep 16px text so iOS does not zoom.
- A `<ul>` whose markers are removed gets `role="list"`, because WebKit drops list semantics from `list-style: none`.
- The `.status` class is a muted note, not the `role="status"` live region.
- Styling adds no `<li>`, heading or link text, and keeps DOM order, except that on home the progress panel comes before the review, weak spots, study and practise links.
- Narrow widths run in desktop Chromium, so they check layout width only. Behaviour on phones and tablets is unverified.

## Accessibility and hosting

- axe runs on every page and a chosen set of interactive states, in the light and dark schemes, with no rules disabled.
- Controls swap in place, so the next one takes focus with `focusOnMount`. A focused control that skips content carries `aria-describedby` pointing at it; the Next buttons do not, because the status region announces the feedback. The choice options, gender articles and the "Words" group of a word-order item carry it too, though nothing focuses them. That item's Check is described by the word buttons of the sentence built, not by their group, whose label would be read in place of the words.
- `AnswerForm.svelte` owns the typed answer box. `FormsAnswerForm.svelte` owns the three verb forms boxes, where Enter moves to the next box and checks from the last. Both use `LetterButtons.svelte`, which types into the box last used. The buttons cancel `mousedown`, so that box keeps the focus and a phone keeps its keyboard (the latter unverified), and a keyboard press returns the focus to the box.
- The card controls are rebuilt for each card, so focus follows the new one. The four grades are a grid: two by two below 30rem, one row from there. Each has a hint under its label that is part of its name ("Good Knew it"), and its own colour: error, warning, accent and success, from Again to Easy. Suspend sits last, below a divider and apart from the answer controls, with a line saying what it does. It is not rebuilt for the next card and can sit in the same place, so it ignores a second press for 500ms. `ignoreRepeatedEnter` stops a held Enter from pressing the next control, on cards, grammar exercises, the finished screen of a session (`SessionDone.svelte`), the deck page and home.
- A session that ends focuses its "more" button, or its heading when there is none (`SessionDone.svelte`). A page that opens with nothing to study focuses nothing. After Unsuspend on a deck page focus goes to the button now in that place, else the last one, else the "Study" link. After home's "Study more" focus goes to the first study link; if the save fails it stays on the button.
- Settings, choice gaps, word-order items and the gender articles auto-focus nothing when they appear.
- In a word-order item (`OrderAnswer.svelte`), adding a word to "Your sentence" moves focus to the word now in its place in "Words" (the last if none), then to Check when none are left; taking one back focuses it in "Words". A pressed word leaves its place, so both groups ignore a repeat click that is near the last one (`repeatsAPress`); `touch-action: manipulation` may make iPhone report no repeat and so disable this (unverified).
- Settings is grouped under the headings "Study", "Backup" and "Sync", each a section named by its heading; a new setting goes into one of them.
- The "Back to home" link is first on every flashcards, grammar, review, weak spots, search and settings page (on Settings before the `h1`), so it is the first Tab stop wherever nothing auto-focuses. In the section layouts it is a bare `<p><a>`, not a list item or nav: specs count list items.
- Feedback sits in an always-present `<div role="status">` outside the `{#if}`, so the change is announced. That screen readers announce it is unverified.
- Hosting, caching and offline use are in `docs/deploy.md`.

## Offline

- The worker never calls `skipWaiting`: a new version takes over only once every page is closed, so no page changes version while in use.
- What the worker does is decided in `src/lib/offline/cache.ts` and unit tested; `src/service-worker/index.ts` only wires events.
- Only `offline.spec.ts` allows `serviceWorkers`. It runs its own server, so that it can stop it or change the files.
- The app icon in `static/icons/` is the only image. The PNG files are rendered from `icon.svg`; render them again after changing it.
