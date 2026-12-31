# German Review

A German review site for levels A1 to B2: text, with German read aloud where your browser has a German voice. It has flashcards (German to English, and English to German with typed answers) and grammar gap and word-order exercises, scheduled with spaced repetition.

It is a SvelteKit single-page app that runs entirely in the browser. There is no account and no web fonts, and the only image is the app icon. Speech comes from the browser’s own voices, preferring one on your device; if it only has an online German voice, the text to be read is sent to that voice’s vendor. After the first visit it works offline. Your progress is stored on your device. Syncing between devices is optional and needs the small service that comes with the Docker deployment; with or without it, the export file is your only backup.

## Usage

### Requirements

Node 26 (`engines.node` in `package.json`; `mise.toml` pins it for [mise](https://mise.jdx.dev)).

### Run it

```sh
npm install
npm run dev
```

The dev server shows all content, including drafts that are not yet reviewed. Restart it after adding a content file.

### Build and serve

```sh
npm run build
npx sirv build --single 200.html
```

The build is static files in `build/`. Any host works if it returns `200.html` for paths that match no file, because the app routes in the browser. See [docs/deploy.md](docs/deploy.md) for hosting and caching. A production build leaves out content that is not marked reviewed.

### Using the site

- Pick your level on the home page or in Settings. The other pages show that level.
- Flashcards: reveal the answer and grade yourself. English to German cards can be typed instead (with ä, ö, ü and ß buttons under the box). A typed answer that is one small typo from the word reads “Wrong, but nearly”; it still counts as Again unless you press “I was right”. A gender drill practises articles: a missed noun comes round again and goes first next time, and noun endings that usually give the article are pointed out. Only a limited number of new cards is offered each day (10 unless you change it in Settings), and you can ask for more. Verbs that have their forms filled in and reviewed also get a verb forms card: you see the infinitive and type the present (er/sie/es), past and perfect in three boxes, or reveal them and grade yourself. A new word you already know can be marked “I know this”: it is checked in about a week and does not use up the limit.
- Listening: “Hear word”, “Hear example” and “Hear sentence” read German aloud when pressed. On an English to German card, tick “Listen” to take the word down by ear: you still see the English meaning, press “Hear word” and type what you hear. Without a German voice in your browser none of these appear.
- When newly reviewed words or verb forms arrive for a level, the “x of N cards started” totals go up, and the home Study link goes back to decks you had finished.
- Grammar: read the explanation, then fill gaps by typing or choosing, or build a sentence by tapping its words in order. Right answers count as Good, wrong ones as Again; after a wrong typed answer or word order you can press “I was right” to count it as Good, on cards too. New points are also limited each day (5 unless you change it).
- The deck and grammar lists show where you are. A deck says how many of its cards you have started, or that all are learned, and how many are due; suspended cards are not counted. A grammar point says Due, Learned or Started. The grammar list’s “Practise due and new points” link is filled when points are waiting.
- Home shows your streak, your progress and what is due to study. What is waiting for you stands out: a flashcards or grammar line with something to study has a coloured edge and bold text, and the Study, Practise and Review links are filled. The streak, in muted text, is only for information. Progress counts what you have started and what you have learned: an item is learned once its review interval is 21 days or more. Below the links, a table shows the reviews coming up on each of the next 7 days.
- Review: when anything is due, home offers one mixed session of the cards and grammar points of every level that are due today. Something due later in the day is offered from midnight.
- Weak spots: words and grammar points graded Again at least twice in the last 30 days, at any level, are listed on their own page, linked from home; a word leads to its search result and a grammar point to its page. “Practise these” goes through them without saving anything, so it changes no schedule and does not count towards your streak.
- Search: words and grammar points of every level, by German or English, with or without umlauts. A word opens to its plural, forms and example; a word form from the glossary shows its definition. Searching by a verb form only finds verbs whose forms have been reviewed.
- Offline and installing: shortly after the first visit, once the app has been stored, the site works with no network. To install it, use your browser's install button or "Add to Home Screen". On iPhone the installed app may keep its own storage, separate from Safari (unverified), so export your progress first and import it in the installed app.
- Updates: a launch downloads a new version in the background, and it takes over once every tab and app window is then closed. This applies locally too: a rebuilt `build/` served on the same port shows the old version until both have happened.
- Backing up: Settings can export your progress to a file and import it again. Progress is stored in this browser, and syncing is no backup, so export regularly. The file also holds your level and daily limits. An older copy of the site cannot read a newer backup, so update the app before importing a backup made by a newer one.
- Syncing: on a site deployed with Docker, “Start syncing” in Settings shows a code; enter it under Settings on your other devices to share progress, the level and the daily limits. The app syncs when it opens, comes back into view or goes out of it, comes online, and shortly after you study. Anyone who has the code can read and change your progress. The server’s copy is not a backup, as a mistake syncs to it too. Importing while syncing adds back what your other devices have. To go back to a backup for good: stop syncing on every device, import the backup on every device, then start syncing with a new code.

## Development

### The verify gate

`npm run verify` is the only gate (there is no hosted CI). It runs these steps in order and stops at the first failure:

1. `npm run lint`: ESLint and a Prettier check.
2. `npm run check`: `svelte-kit sync`, then `svelte-check`, then a type check of the service worker.
3. `npm test`: Vitest unit tests.
4. `npm run validate-content`: validates `content/` and the end-to-end fixture in `e2e/content/`.
5. `npm run test:e2e`: builds once against `e2e/content`, then runs Playwright (Chromium only) against the built site.

Install the browser once with `npx playwright install chromium`. `npm run format` rewrites formatting.

### Tests

- Unit tests sit next to the code as `src/**/*.test.ts` and `deploy/**/*.test.ts`.
- End-to-end tests are in `e2e/*.spec.ts`. They use a small, fully reviewed fixture, not the real content.

### Adding content

Content is JSON: `content/<level>/words/<topic>.json` for flashcard decks and `content/<level>/grammar/<point-id>.json` for grammar points. `content/<level>/glossary.json` holds definitions for words the lists do not cover. `content/levels.json` lists the released levels and the order of decks and points.

- A deck file needs a `title`, the name shown for it, unique within its level. Its `topic` is the file name and part of the URL.
- Every word, point and item has a `reviewed` flag. A released level may contain no unreviewed grammar point, and each of its points needs a reviewed item; words, other items and glossary entries may wait there. The dev server shows unreviewed content, and the build drops it.
- `npm run validate-content` checks the files and `npm run content-report` prints how much each level holds and which levels are released.
- Run `npm run format` after editing JSON, and restart the dev server after adding a file.

The content schema is in [src/lib/content/schema.ts](src/lib/content/schema.ts) and the authoring conventions are in [docs/agents/content.md](docs/agents/content.md). The rules that apply everywhere are in [AGENTS.md](AGENTS.md).

## Architecture

The app has four layers. Data flows one way, from content files to the screen, and progress is written back to the browser.

```mermaid
flowchart LR
  content["content/ JSON"] --> validate["Validation (schema.ts, validate.ts)"]
  validate --> plugin["Vite plugin"]
  plugin --> virtual["virtual:content"]
  virtual --> app["SvelteKit SPA (src/routes)"]
  app --> lib["Domain logic (src/lib)"]
  app --> store["ProgressStore"]
  store --> idb[("IndexedDB")]
  store <--> file["Export / import file"]
```

(The diagram uses Mermaid. Whether your viewer renders it is not guaranteed; the text below says the same.)

**Content.** Decks and grammar points are JSON files. `src/lib/content` validates them with Zod schemas and extra rules, and a Vite plugin exposes the result to the app as the module `virtual:content`. On `build` the plugin drops unreviewed content; on `dev` it keeps everything. The app reads content only through that module.

**App.** `src/routes` is a SvelteKit app with server-side rendering off, built by the static adapter into plain files with a `200.html` fallback. Pages cover the home dashboard, flashcards, grammar, review, weak spots, search and settings.

**Domain logic.** `src/lib` holds the behaviour, kept free of the UI and tested on its own: `flashcards` and `grammar` build study queues and sessions, `review` mixes what is due from both and finds the weak spots, `marking` checks typed answers, `scheduling` wraps `ts-fsrs` for spaced repetition, `stats` computes the streak, progress, what is due and the forecast of coming reviews, `search` looks up words and grammar points, `speech` reads German aloud, and `time` supplies an injected clock and local-day arithmetic so tests control time.

**Progress.** Progress is stored in IndexedDB behind the `ProgressStore` interface in `src/lib/progress`. The export file carries a schema version, with a migration step for each older version, and is the only backup.

**Sync.** Off unless turned on. `src/lib/sync` merges this device’s progress with a copy kept by the service in `deploy/sync`, which only stores it. See [docs/agents/sync.md](docs/agents/sync.md).
