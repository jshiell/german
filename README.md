# German Review

A text-only German review site for levels A1 to B2. It has flashcards (German to English, and English to German with typed answers) and grammar gap exercises, scheduled with spaced repetition.

It is a SvelteKit single-page app that runs entirely in the browser. There is no server, no account, no images and no web fonts. Your progress is stored on your device, so the export file is your only backup.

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

- Pick your level in Settings. The other pages show that level.
- Flashcards: reveal the answer and grade yourself. English to German cards can be typed instead, and a gender drill practises articles. Only a limited number of new cards is offered each day, and you can ask for more.
- Grammar: read the explanation, then fill gaps by typing or choosing. Right answers count as Good, wrong ones as Again. New points are also limited each day.
- Home shows your streak, your progress and what is due to study.
- Backing up: Settings can export your progress to a file and import it again. Progress lives only in this browser, so export regularly.

## Development

### The verify gate

`npm run verify` is the only gate (there is no hosted CI). It runs these steps in order and stops at the first failure:

1. `npm run lint`: ESLint and a Prettier check.
2. `npm run check`: `svelte-kit sync`, then `svelte-check`.
3. `npm test`: Vitest unit tests.
4. `npm run validate-content`: validates `content/` and the end-to-end fixture in `e2e/content/`.
5. `npm run test:e2e`: builds once against `e2e/content`, then runs Playwright (Chromium only) against the built site.

Install the browser once with `npx playwright install chromium`. `npm run format` rewrites formatting.

### Tests

- Unit tests sit next to the code as `src/**/*.test.ts`.
- End-to-end tests are in `e2e/*.spec.ts`. They use a small, fully reviewed fixture, not the real content.

### Adding content

Content is JSON: `content/<level>/words/<topic>.json` for flashcard decks and `content/<level>/grammar/<point-id>.json` for grammar points. `content/levels.json` lists the released levels and the order of decks and points.

- Every word, point and item has a `reviewed` flag. A released level may contain no unreviewed content. The dev server shows unreviewed content, and the build drops it.
- `npm run validate-content` checks the files and `npm run content-report` prints how much each level holds and which levels are released.
- Run `npm run format` after editing JSON, and restart the dev server after adding a file.

The full content rules, such as ids, gap sentences and ordering, are in [AGENTS.md](AGENTS.md).
