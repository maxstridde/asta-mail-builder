# AStA Mail Builder

A small browser-based tool for writing AStA Uni Bonn emails (the monthly newsletter, the chair's mail to all students, …) in Markdown and exporting it as a ready-to-send HTML email in the AStA corporate template. No backend, no accounts — everything runs client-side and is saved to `localStorage`.

Live app: deployed automatically to GitHub Pages on every push to `main`.

![Editor demo](social-preview/assets/editor-demo.gif)

## Usage

1. Pick a mail type under **Start from** (Newsletter, Mail to all students, Blank). It fills every field with that type's defaults.
2. Fill in the German and English content section by section: Greeting (incl. title), Introduction, Table of Contents, Main Text, Final Greeting (sign-off) and Footer. The rich-text fields take Markdown.
3. Watch the live preview on the right update as you type.
4. Click **Copy HTML** and follow **How to send the mail** at the top of the page (Thunderbird + the *HTML Source Editor* add-on). **Export .html** downloads the mail as a file, **Export PDF** opens the print dialog for a phone-width, single-page PDF.

Details:

- **Headings:** `#` to `#####` (H1–H5). In the mail every heading becomes one level smaller, so the title stays the only main heading. H6 is not supported; it is flagged yellow and exported as H5.
- **Links:** `[text](https://…)`, or select text and paste a URL over it. `(` and `[` close themselves.
- **Sympa greeting:** with *Sympa: On*, the greeting keeps Sympa's personalization (`[% IF user.gecos %] … [% END %]`), so every recipient gets their name. Turn it off for lists without names.
- **Table of contents:** switch it on/off. Enter topics one per field (reorder with ↑/↓), or switch *Topics as Markdown* on and write the list (or anything else) in Markdown.
- **Sign-off:** at the end of the mail or right after the introduction.
- **Footer:** a list of blocks (text, link, email, phone) you can add, remove and reorder with ↑/↓.
- **English: On/Off** includes or drops the English half; your English text is kept either way.
- **Draft name:** give the mail you're working on a name (e.g. "Newsletter Dezember 2026"); exported Drafts, HTML files and PDFs are named after it.
- **Drafts:** edits are auto-saved in your browser. **Export Draft** downloads all fields as a JSON file, **Import Draft** loads one back. Drafts from older versions are converted automatically.
- **Reset / Clear all** goes back to the newsletter defaults.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check + production build to dist/
npm run preview  # preview the production build
```

Any modern evergreen browser is sufficient — the app relies only on standard `navigator.clipboard`, `Blob`, and `localStorage` APIs, with no polyfills required.

## Deployment

Pushing to `main` triggers the GitHub Actions workflow (`.github/workflows/deploy.yml`), which builds `dist/` and publishes it to GitHub Pages.

First-time setup on the repo (one-time, manual — can't be scripted):

1. **Settings → Pages → Build and deployment → Source** → set to **Deploy from a branch**, then pick branch **`gh-pages`** (created automatically by the workflow on first run), folder **/ (root)**.
2. **Settings → Actions → General → Workflow permissions** → enable **Read and write permissions** so the default `GITHUB_TOKEN` can publish (required by `peaceiris/actions-gh-pages`). No additional secrets are needed.

## Configuration

The attribution note at the bottom of the page is built from four `define` constants in `vite.config.ts`: `__APP_CREATED__`, `__APP_AUTHOR__`, `__APP_CONTACT_EMAIL__`, `__APP_REPO_URL__`.

To add a mail type, add an entry to `PRESETS` in `src/presets.ts`.

## License

All rights reserved, see `LICENSE`. The AStA logo and corporate design belong to the AStA Uni Bonn; use only with permission. The site is unlisted (`noindex`).

## Social preview

![OG preview](social-preview/asta-og.png)

This image is also uploaded as the repo's social preview card (**Settings → General → Social preview**), shown when the repo or live app link is shared on GitHub, Slack, etc. Regenerate it with `social-preview/og-asta.sh`; see `social-preview/README.md` for the full image-tooling docs.

## Stack

Vite + TypeScript, [EasyMDE](https://github.com/Ionaru/easy-markdown-editor) for the Markdown editors, and [marked](https://github.com/markedjs/marked) for Markdown → HTML rendering. See `CLAUDE.md` for the full architecture and template-injection details.
