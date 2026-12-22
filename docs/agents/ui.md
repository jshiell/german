# UI

## Dashboard

- The home page adds no `<li>`: `home.spec.ts` asserts the level list. Its study and practise link names must not contain "Flashcards", "Grammar" or "Settings", which that spec finds by substring.
- The streak and progress lines share one panel and the links sit outside it. With no level stored, a status sentence follows the panel, not a second Settings link.
- The gender drill writes no log, so it does not extend the streak.
- Days follow the device's current time zone, so travel can merge or split days. This is a documented limit, not a bug to fix.

## Styling

- One global stylesheet, `src/app.css`: no framework, web fonts or images, and no theme toggle.
- Never put `overflow-x: hidden` on `html`, `body` or `main`: it would hide the overflow `layout.spec.ts` looks for.
- Controls are at least 44px high and prompts at least 24px. Inputs keep 16px text so iOS does not zoom.
- A `<ul>` whose markers are removed gets `role="list"`, because WebKit drops list semantics from `list-style: none`.
- The `.status` class is a muted note, not the `role="status"` live region.
- Styling adds no `<li>`, heading or link text, and keeps DOM order.
- Narrow widths run in desktop Chromium, so they check layout width only. Behaviour on phones and tablets is unverified.

## Accessibility and hosting

- axe runs on every page and interactive state with no rules disabled.
- Controls swap in place, so the next one takes focus with `focusOnMount`. A focused control that skips content carries `aria-describedby` pointing at it; the Next buttons do not, because the status region announces the feedback.
- Settings, choice gaps and the gender articles auto-focus nothing.
- Feedback sits in an always-present `<div role="status">` outside the `{#if}`, so the change is announced. That screen readers announce it is unverified.
- Hosting, caching and the PWA decision are in `docs/deploy.md`.
