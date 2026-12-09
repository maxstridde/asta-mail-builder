# Notes for the generic mail-builder

Things built here (asta-mail-builder v2, Dec 2026) that are worth porting when the two repos are merged (see `docs/adr/0001-develop-separately-from-mail-builder.md`). Nothing here has been ported yet.

- **Presets as mail types**: a mail type is just a built-in Draft (`src/presets.ts`); a "Start from" selector loads one. Generic version: let instances ship their own presets.
- **Footer blocks**: footer as an ordered list of `{ type: text|link|email|phone, text, url }`, with old fixed-field Drafts migrated by `normalizeDraft()`.
- **↑/↓ reorder widget** shared by ToC topics and footer blocks (`appendRow()`), no drag and drop.
- **Heading shift**: editor H1–H5 → mail H2–H6, H6 clamped; ToC title as a styled `<p>` instead of `<h4>`.
- **Paste a URL over a selection → Markdown link**, and CodeMirror's `closebrackets` addon for `()[]`.
- **Export PDF**: hidden iframe at 420px, `@page` sized from measured height; force the template's mobile media-query rules (Chrome ignores them in print), 3% + 20px margin, a fixed footer-black layer behind the mail so the margin is invisible (an element: Firefox does not print the html/body background).
- **Template as a frame** with `{{CONTENT}}` / `{{FOOTER}}`, content built in code, and `stripComments()` keeping only `<!--[if mso]>`.
- **ToC as Markdown** as an alternative to topic fields, both kept in the Draft.
- **Sign-off position** (after intro / at end) and **ToC on/off**.
- **Bug fixes**: `escapeHtml` now escapes `"` (attribute values); template placeholders are replaced with function replacers so `$` in user text is not read as a replace pattern.
- **Unlisted deploy**: `noindex` meta; a `robots.txt` under a project-page subpath has no effect.
