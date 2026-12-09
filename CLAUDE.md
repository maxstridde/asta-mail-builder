# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

AStA Uni Bonn — Mail Builder. A Vite + TypeScript app that lets a user write an AStA email (monthly newsletter, chair's mail to all students, …) in Markdown and produces a ready-to-copy HTML email in the AStA corporate design. No backend, no framework. Vocabulary: `GLOSSARY.md`. Developed separately from the generic `mail-builder` (`docs/adr/0001-…`); ideas worth porting go to `docs/for-mail-builder.md`. All rights reserved (`LICENSE`); the site is unlisted (`noindex`).

Status: feature-complete and shipping. See `README.md` for user-facing usage instructions.

## Deployment target

GitHub Pages, deployed automatically via GitHub Actions on every push to `main`. Build output is `dist/`. Repo: `https://github.com/maxstridde/asta-mail-builder`.

## Project structure

```
asta-mail-builder/
├── index.html                   # Vite entry point
├── src/
│   ├── main.ts                  # app logic + email assembly
│   ├── presets.ts               # Draft type, mail-type presets, old-Draft migration
│   ├── style.css                # builder UI styles
│   └── template.html            # email frame with {{CONTENT}} / {{FOOTER}} (imported as ?raw)
├── docs/template-notes.md       # why the email HTML looks the way it does
├── vite.config.ts
├── tsconfig.json
├── package.json
├── README.md
└── .github/
    └── workflows/
        └── deploy.yml
```

## npm dependencies

```json
{
  "dependencies": {
    "easymde": "latest",
    "font-awesome": "^4.7.0",
    "marked": "^12.0.0"
  },
  "devDependencies": {
    "vite": "latest",
    "typescript": "latest"
  }
}
```

Import in `src/main.ts`:
```ts
import EasyMDE from 'easymde'
import { marked } from 'marked'
import 'easymde/dist/easymde.min.css'
import 'font-awesome/css/font-awesome.min.css' // toolbar icons, bundled (EasyMDE: autoDownloadFontAwesome: false)
import templateHtml from './template.html?raw'
```

## Vite config

```ts
// vite.config.ts
import { defineConfig } from 'vite'
export default defineConfig({
  base: '/asta-mail-builder/',
})
```

## GitHub Actions workflow

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

## Page layout

Two-column layout: left panel = all inputs, right panel = live preview iframe. Stacks vertically below 900 px (`.layout` gets `align-items: stretch`).

`.app-header` is `position: fixed`; its height is `--header-height` in `:root`, the single source for the layout offset and the sticky preview's `top`/`height`. A muted `.site-footer` note sits after `.layout` in normal flow. On wide screens the preview is sticky with its own scrollbar; on narrow screens it rejoins page flow and `updatePreview()` sizes the iframe to its content (load handler, gated on `MOBILE_QUERY`).

**Left panel, top to bottom:**
- "How to send the mail (Thunderbird)" `<details id="send-instructions">`, red-bordered, opened automatically on the first visit (no localStorage yet)
- Copy HTML / Export .html / Export PDF / Reset buttons
- Markdown hints (headings H1–H5, links)
- "Start from" preset `<select id="preset">`
- "Draft name" `<input id="draft-name">`
- English toggle + Export Draft + Import Draft (+ hidden file input, `#draft-feedback`)
- Greeting (`<details>`: titles, English notice, Sympa toggle + greetings per language)
- Introduction (DE + EN EasyMDE)
- Table of Contents (`#toggle-toc`, then `#toc-fields`: `#toggle-toc-markdown`, titles, and per language either the topic list (`.toc-topic-fields`) or a Markdown editor (`.toc-topic-md`))
- Main Text (DE + EN EasyMDE)
- Final Greeting (`<details>`: `#sign-off-position` select, two lines per language)
- Footer (`<details>`: `#footer-list` of blocks, `#footer-add-type` + `#footer-add`)
- Copy / Export / Export PDF, Reset (bottom)

**Pairing rule:** DE above EN in each section, labelled `DE — <Section>` / `EN — <Section>`; every EN element has class `english-only`.

## State: the Draft

`Draft` (in `src/presets.ts`) is the single state shape: used by localStorage (key `asta-mail-builder`), Export/Import Draft, and presets. Fields: titles, English notice, `sympaModeDE/EN` + greetings, intros, `tocEnabled`, ToC titles + `deToc`/`enToc` (string arrays) + `tocMarkdown` and `deTocMd`/`enTocMd` (both kept, `tocMarkdown` picks which one renders), mains, `signOffPosition` (`'afterIntro' | 'end'`), `de/enFinalGreeting1/2`, `footer: FooterBlock[]`, `englishEnabled`, `draftName` (empty in every preset).

`FooterBlock = { type: 'text' | 'link' | 'email' | 'phone', text, url }` (`url` only for links; email → `mailto:text`, phone → `tel:` + digits/`+`; text keeps line breaks).

`normalizeDraft()` merges any loaded JSON over the newsletter preset and converts old Drafts with fixed `footer*` fields into blocks. Every load path (localStorage, import) goes through it.

**Mail types are presets** (`PRESETS` in `src/presets.ts`: `newsletter`, `chair`, `blank`). Selecting one asks `confirm()` and then `applyState(presetDraft(name))`. Add a mail type by adding an entry. Reset applies the newsletter preset.

## Lists: topics and footer blocks

`appendRow(list, fields)` builds one row with ↑ / ↓ / − buttons (move via `before`/`after` on the DOM sibling, then `scheduleUpdate`). ToC topics and footer blocks both use it; values are read back from the DOM in order (`getTocValues`, `getFooterBlocks`, which reads `data-type` on the row and `data-field` on inputs). No drag and drop by design.

## Editors

EasyMDE with `EDITOR_TOOLBAR_OPTIONS` (no `image`, no `check-list`; H1–H3 buttons). Six editors: intro, ToC Markdown and main, each DE + EN (`allEditors()`). Switching *Topics as Markdown* on with an empty editor fills it from the topic fields as a numbered list; hidden editors get `codemirror.refresh()` when shown. Each editor also gets:
- CodeMirror's `closebrackets` addon (`autoCloseBrackets: '()[]'`), imported from the `codemirror` package EasyMDE already depends on.
- `linkOnPaste`: pasting an `http(s)://` or `mailto:` URL over a selection inserts `[selection](url)`.
- A debounced (700 ms) H6 check: `######` outlines the editor yellow, shows a `.heading-warning-hint` below it, turns all Copy/Export buttons yellow (`has-warning`), and `confirmIfHeadingWarning()` asks before copy/export. Advisory only.

## Greeting logic (Sympa)

With Sympa mode on, the greeting is real Sympa template syntax that must reach Sympa unchanged:

```
<p>[% IF user.gecos -%] Hallo [% user.gecos %], [%~ ELSE -%] Hallo![%~ END -%]</p>
```

`buildGreeting(named, fallback)` swaps the literal `[Sympa Name]` for `[% user.gecos %]`. With Sympa mode off, the greeting is a plain `<p>`. Lists without names (e.g. `uni-studis`) use Sympa off.

## Email assembly

`src/template.html` is only the frame (head + fallback `<style>`, Outlook `<!--[if mso]>` block, header with base64 logo, stripe, content card, footer) with two placeholders, `{{CONTENT}}` and `{{FOOTER}}`. It contains no other comments; the reasoning lives in `docs/template-notes.md`.

`assembleHtml(draft)` builds:
1. English notice (only if English is on and the notice is non-empty)
2. `buildLanguageBlock('de')`: h1 title, greeting, intro, [sign-off if `afterIntro`], [ToC box if `tocEnabled`: topic fields as `<ol>`, or the rendered ToC Markdown; skipped if title and list are empty], main, [sign-off if `end`]. Empty title/greeting/sign-off/ToC parts are skipped.
3. If English is on: divider + `buildLanguageBlock('en')`
4. Footer: one `<p>` per non-empty block

Placeholders are replaced with function replacers (so `$` in user text is literal), then `stripComments()` removes every HTML comment except `<!--[if …`. `escapeHtml` escapes `& < > "`.

## Inline styles and headings

Email clients strip `<style>`, so dynamic content carries inline styles. `postProcess()` runs on Markdown output:
- `shiftHeadings()`: `<hN>` → `<h{min(N,5)+1}>` with inline size (h2 24px, h3 20px, h4 18px, h5/h6 16px) and `#85152A`. The title stays the only `<h1>` per language block.
- `<a>`, `<ol>`, `<ul>` get inline styles.

The ToC title is a bold 18px `<p>`, not a heading, so it never matches a body heading (caniemail: px size, bold and positive margins on `<p>` work in Outlook, Gmail, Apple Mail, Thunderbird).

## Live preview

`previewIframe.srcdoc = assembleHtml(state)` on every editor `change` / input `input`, debounced 200 ms; also saves to localStorage. Scroll position is captured before and restored in a single `{ once: true }` load handler (`pendingPreviewLoad`), which also does the mobile height resize.

## Buttons

- **Copy HTML**: clipboard, "Copied!" for 1.5 s
- **File names** come from the Draft name (`fileBaseName()`: characters file systems reject become `-`); without a name: `asta-mail.html`, `asta-mail-draft.json`, `asta-mail.pdf`. The PDF name comes from the print frame's `<title>`, which is set to the same base name.
- **Export .html**: downloads `<name>.html`
- **Export PDF**: renders the mail in a hidden 420 px iframe, forces the template's `max-width:600px` rules (Chrome ignores that media query when printing), sets `@page { size: 420px <height> }` with height = content × 1.03 + 20 px, and calls `print()`. A fixed full-page black layer (`body::before`, `z-index:-1`, html/body made transparent) sits behind the mail, so the safety margin reads as footer, not as a gap; it has to be an element because Firefox does not print the page background. One long page in Chrome/Firefox; Safari may split pages.
- **Export / Import Draft**: `<name>.json`; import goes through `normalizeDraft`, parse errors show in `#draft-feedback`.
- **Reset / Clear all**: confirm, clear localStorage, apply the newsletter preset
- **English / Sympa / ToC toggles**: pill buttons (`setToggle`), state kept in module variables, field values kept when off

## Site footer note

`renderSiteFooterNote()` builds the attribution + "All rights reserved" sentence from four Vite `define` constants in `vite.config.ts`: `__APP_CREATED__`, `__APP_AUTHOR__`, `__APP_CONTACT_EMAIL__`, `__APP_REPO_URL__` (typed in `src/vite-env.d.ts`).

## AStA brand color

`#85152A` — used for links, headings, the ToC title and template accent elements.

## What NOT to build

- No backend, API calls, or server
- No user accounts or saved sessions
- No image upload (logo is base64-embedded in the template)
- No React, Vue, or Angular — vanilla TypeScript only

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root (created lazily). See `docs/agents/domain.md`.
