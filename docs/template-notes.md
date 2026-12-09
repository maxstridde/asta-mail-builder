# Email template notes

Why `src/template.html` and the HTML assembled in `src/main.ts` look the way they do. The shipped email carries no explanatory comments, so the reasoning lives here.

## Structure

- `src/template.html` is only the frame: `<head>` with the fallback `<style>` block, the red header with the logo, the stripe, the white content card and the dark footer. Two placeholders, `{{CONTENT}}` and `{{FOOTER}}`, are filled by `assembleHtml()`.
- Everything inside the card (English notice, title, greeting, introduction, sign-off, table of contents, main text, English block) is built in `main.ts`, because its order and presence depend on settings (English on/off, ToC on/off, sign-off position).
- As a last step, `stripComments()` removes every HTML comment from the result, including any the user typed in Markdown, **except** Outlook's conditional comment `<!--[if mso]> … <![endif]-->`, which Outlook needs.

## Inline styles everywhere

Many mail clients (notably Gmail in some views and Outlook) strip or ignore `<style>` blocks. Every element that matters therefore carries an inline `style=""`, and the `<style>` block is only a fallback. `postProcess()` adds inline styles to Markdown output (`a`, `ol`, `ul`, `h2`–`h6`).

## Headings

- The title is the only `<h1>`. Editors allow H1–H5; on export every heading moves one level down (H1→H2 … H5→H6). An H6 typed anyway is clamped to H5 first, so it also becomes `<h6>`.
- Sizes: h1 26px, h2 24px, h3 20px, h4 18px, h5/h6 16px, all `#85152A`.
- The ToC title is a bold inline-styled `<p>` (18px), not a heading, so it never looks the same as a body heading. caniemail.com reports full support for px `font-size`, `font-weight: bold` and positive `margin` on `<p>` in Outlook (Windows and .com), Gmail, Apple Mail and Thunderbird (checked 2026-12).

## Logo

The logo is a base64 PNG inside a fixed-width (300px) table. Thunderbird strips `max-width` from a bare `<img>`, so the table keeps the size cap. Some senders (e.g. the uni webmail) convert it into an attached image on send; that is fine.

Thunderbird also turns it into an attachment when sending. Without a hint it names the file with 16 random characters (`qfUkhlVmbgOsWW0C.png`). The `filename=AStA-Logo.png` parameter in the data URI fixes that: Thunderbird reads it in `MsgUtils.pickFileNameFromUrl()` (`mailnews/compose/src/MimeMessageUtils.sys.mjs`, regex `/filename=(.*);/`). It must be exactly `filename=`, not `name=`, and it must come right before `;base64`. Browsers ignore the extra parameter.

## Outlook (`<!--[if mso]>`)

The conditional block in `<body>` forces borders off and the grey background on for Outlook's Word rendering engine, which otherwise draws borders around table cells and paints white backgrounds.

## Sympa greeting

With Sympa mode on, the greeting is real Sympa template syntax and must reach Sympa unchanged:

```
<p>[% IF user.gecos -%] Hallo [% user.gecos %], [%~ ELSE -%] Hallo![%~ END -%]</p>
```

Sympa replaces it per recipient. `[Sympa Name]` in the input field is swapped for `[% user.gecos %]`. Lists without names (e.g. the all-students list) should use Sympa mode off and a plain greeting.

## Footer

The footer is a list of blocks, each rendered as its own `<p>`: text (line breaks become `<br>`), link, email (`mailto:`) and phone (`tel:`, digits and `+` only). Links use `#cccccc` and are underlined, inline.

## Dark mode

`color-scheme: light` meta tags ask clients not to recolor the mail.
