# asta-mail-builder v2 — spec

Status: implemented on branch feature/v2-chair-mail (decided 2026-12-09 in a grilling session). Goal: the tool serves both the Öff-Referat newsletter and the AStA chair's mail to all students (`uni-studis` Sympa list). Separate from `mail-builder` (ADR 0001). Terms: see GLOSSARY.md.

Reference: chair mail of 2026-06-20 — plain greeting (no Sympa name), sign-off right after the introduction (none at the end), numbered H1 section headings, ToC entries as plain text, footer = address / vorsitz@ email / homepage link, all HTML comments shipped.

1. **Mail types = presets.** "Start from:" selector with Newsletter, Chair mail, Blank. Each is a built-in Draft JSON; loading asks for confirmation before overwriting. No other mail-type logic.
2. **Sign-off position** setting: `after introduction` | `at end`, stored in the Draft. Newsletter = at end, Chair = after introduction.
3. **ToC on/off** toggle (like the English toggle), stored in the Draft.
4. **Reorder** Topics and Footer blocks with ↑/↓ buttons per row (one shared widget). No drag and drop.
5. **Footer blocks**: types Text (textarea, line breaks kept), Link (text + URL), Email (address → `mailto:`), Phone (number → `tel:`). Each block is its own line. "+ Add" with a type picker; ↑/↓ and remove per block.
6. **Draft migration**: old Drafts / localStorage with fixed footer fields are converted to blocks on load.
7. **Headings**: editor allows H1–H5; output shifts each by one (H1→H2 … H5→H6), so the title stays the only `<h1>`. H6 in the editor is not allowed (keep the yellow warning mechanism, now only for H6); if exported anyway it is clamped to H5 → `<h6>` in the mail. ToC title becomes an inline-styled `<p>` (bold, 18px, #85152A) instead of `<h4>` — caniemail confirms px font-size, bold and positive margins on `<p>` are supported in Outlook Win, Outlook.com, Gmail, Apple Mail, Thunderbird. Inline styles: H2 24px, H3 20px, H4 18px, H5/H6 16px, all #85152A.
8. **Paste**: URL pasted over a selection → `[selection](url)`. Auto-close brackets only if EasyMDE/CodeMirror supports it via config.
9. **Export PDF**: print dialog of the assembled email at ~420px width as one long page (`@page` size set from measured content height). No new dependency. Verify Safari; best effort there.
10. **Strip comments**: (changed during implementation) the template was reduced to a frame with `{{CONTENT}}` / `{{FOOTER}}` placeholders and no comments; the content is built in `main.ts`, since sign-off position and ToC toggle need it anyway. A last step still removes every comment (incl. ones typed in Markdown) except `<!--[if mso]>…<![endif]-->`. Explanatory comments moved to `docs/template-notes.md`.
11. **Send instructions**: Thunderbird + HTML Source Editor add-on (new mail → To/Subject → add-on HTML tab → select all, replace Thunderbird's default `<html>…<p><br></p>…</html>` → paste → back → send). Section moves to the top, prominent red-bordered "▶ How to send" toggle, open on first visit. Thunderbird only.
12. **Unlisted site**: `noindex` meta (robots.txt dropped: it only counts at the domain root, not under `/asta-mail-builder/`); remove JSON-LD; keep OpenGraph; LICENSE "All rights reserved; AStA logo © AStA Uni Bonn; use only with permission"; package.json `"UNLICENSED"`; site-footer note: "Built in summer 2026 by Max for the AStA Uni Bonn. All rights reserved: the AStA logo and corporate design belong to the AStA Uni Bonn. Use only with permission of the AStA. Source: <repo link>. Questions or feedback? Reach out at <email>." (`__APP_CREATED__` = `summer 2026`; repo link kept for now). Later (other week): private repo via GitHub Pro.
13. **For mail-builder**: anything worth porting goes into `docs/for-mail-builder.md`.
14. **Delivery**: one branch, a commit per feature, build + browser check, code review, one PR; user merges.
