# AStA Mail Builder — Review and Relationship to `mail-builder`

> **Superseded in part (Dec 2026):** the advice to freeze features was overridden by `docs/adr/0001-develop-separately-from-mail-builder.md`; v2 added mail types for the AStA chair. Ideas to port go to `docs/for-mail-builder.md`.

Reviewed: `src/main.ts` (781 lines), `src/template.html`, `index.html`,
`src/style.css` (skimmed), `vite.config.ts`, `package.json`, the deploy
workflow, `README.md`, `CLAUDE.md`, and the git history (`main` at `48dac06`,
2026-07-07). Compared against `maxstridde/mail-builder` (branch
`docs/ponytail-audit-plan` at `cbf6663`), which has its own, longer
`REVIEW.md`. Nothing was run. Claims about mail-client behavior that I could
not check are marked **"verify"**.

This document has two jobs: say what should happen to this repo in relation to
the generic one (sections 1–3), and list what is wrong in this code as it
stands (sections 4–5).

---

## 0. The short version

- **Do not turn this into a fork of `mail-builder` now.** GitHub does not
  allow forking your own repo into the same account, the two repos share no
  git history, and the AStA-specific parts are edits to the very lines the
  generic repo is about to restructure.
- **Do not keep developing it as a second application either.** After two
  weeks of parallel work each repo already has fixes the other lacks.
- **Target: this repo becomes a configuration of the generic app** — defaults,
  logo, and a build workflow, with no application code. That needs a small
  "instance config" feature in `mail-builder` first.
- **Until then: freeze features here**, fix the handful of real bugs in
  section 4, and resolve the license contradiction in 4.1.

---

## 1. Where the two repos stand

| | `asta-mail-builder` (this repo) | `mail-builder` |
|---|---|---|
| GitHub | public, **no license**, not a fork | public, MIT, not a fork |
| History | 23 commits, 2026-06-25 to 2026-07-07 | 6 commits, starts 2026-06-25 as one squashed commit |
| Shared git history | none | none |
| Live at | `maxstridde.de/asta-mail-builder/` | `maxstridde.de/mail-builder/` |
| `main.ts` | 781 lines | 1058 lines |
| State keys | `de*` / `en*` | `lang1*` / `lang2*` |
| `localStorage` key | `asta-mail-builder` | `mail-builder` |
| Extra dependency | — | `wcag-contrast` |

The generic repo was derived from this code on 2026-06-25. Both were then
developed separately. Changes were ported by hand at least once (commit
`8e0628e`, "add layout fix instructions from mail-builder"), and several were
never ported.

### 1.1 What this repo has that the generic one lacks

| Feature | Commit | Worth upstreaming? |
|---|---|---|
| `heading-2` / `heading-3` toolbar buttons instead of the cycling `heading` button | `61acfc9` | Yes, as is. The generic toolbar can still produce the H1 it then warns about. |
| Unsubscribe link omitted when its text is empty; no trailing dot | `415a0b3` | Yes. The generic template still has the stray dot. |
| Source link in the site footer (`__APP_REPO_URL__`) | `3eef953` | Yes. The generic app, the open-source one, has no link to its source. |
| Switchable Sympa/plain greeting with a `[Sympa Name]` placeholder | `c46c60e` | As an idea, generalized to "personalized greeting with fallback" for any mailing tool. A decision for the generic repo. |
| Pill toggles with a visible `.off` state | `8261d93` | Yes; clearer than the generic "English: On" button. |
| Separate stripe color (`#b03c51`) | original | As a theme token. The generic stripe uses `opacity`, which Outlook ignores. |
| Heading re-check after import and reset | `9e7a52e` | Not needed there; the generic code gets it through the editor's change event. |

### 1.2 What the generic repo has that this one lacks

- **A cleaned-up template and injection code.** One marker shape
  (`<!-- EDIT Name --> … <!-- EDIT --> … <!-- Name End -->`), unique names,
  and a 25-line `replaceSection`. This repo still has the original (see 4.4).
- Editable language names, accent color with contrast badge, logo import and
  recolor, sample newsletter. None of these are wanted for a fixed corporate
  design, which is the point of section 2.
- `permissions: contents: write` and `force_orphan` in the deploy workflow.

### 1.3 What is identical and broken in both

The preview iframe without `sandbox`, `escapeHtml` not escaping quotes, `$`
handling in `String.replace`, unvalidated draft import, no handling of a
corrupt saved state, no tests, `"latest"` dependency ranges, Node 20 in CI,
unlabelled form fields. Section 4 covers them as they apply here.

---

## 2. Options for the relationship

### A. Stay separate, keep developing both

No migration cost. Every fix and improvement is done twice or silently missed,
and the list in 1.1/1.2 shows that already happening. The two codebases also
get harder to compare the longer this runs, since the generic one is about to
be restructured.

Reasonable only in the variant **"separate, but frozen"**: this repo gets
security fixes and nothing else.

### B. Become a git fork of `mail-builder`

Meaning: same history, AStA changes as commits on top, synced with
`git merge upstream/main`.

- **GitHub will not create it.** An account cannot fork a repository it owns.
  A real fork needs another owner, such as an AStA organization. The
  alternative is a normal repo with an `upstream` remote: functionally the
  same, but with no fork link on GitHub and no "sync fork" button.
- **The history has to be thrown away.** The repos share no commits. You would
  create a new branch from `mail-builder`, re-apply the AStA changes by hand,
  and make it `main`, keeping the current history on a tag or archive branch.
- **Every upstream change would conflict.** The AStA differences are not
  additions in separate files. They are different values and different markup
  on the same lines of `main.ts`, `index.html` and `template.html`: the brand
  color in about 20 places, the baked-in logo, the `de`/`en` naming in every
  identifier, the Sympa block in the middle of the greeting section. The
  generic review proposes rewriting exactly those regions (field registry,
  one language block rendered N times, optional sections). A fork carrying a
  patch set across that would need manual conflict resolution on every sync.

A fork is the right tool when downstream changes live in files upstream never
touches. Getting to that state is option C, and once you are there the fork
relationship adds nothing a pinned checkout does not.

### C. Become a configuration of `mail-builder` (recommended)

The generic app learns to read an "instance config": defaults for every field,
a logo, optionally a template, and which controls to hide. This repo then
contains:

```
asta-mail-builder/
├── instance.json        # defaults: texts, colors, language names, footer
├── logo.png             # the AStA logo
├── template.html        # only if the generic template cannot express the look
├── .github/workflows/deploy.yml   # check out mail-builder at a tag, add the
│                                  # files above, build with base /asta-mail-builder/
└── README.md
```

No TypeScript, no CSS, no `package.json` of its own. Upgrading means changing
one tag in the workflow. Nothing can diverge because there is nothing to
diverge.

Why this fits:

- The AStA version is, by construction, the generic app with fixed choices.
  The generic repo's `CLAUDE.md` describes itself as the AStA builder "converted
  into a generic tool".
- Most of what the config needs is already recommended in the generic review
  for unrelated reasons: defaults from a JSON file (forkability), theme tokens
  beyond the accent, custom templates, a field registry.
- The AStA assets stay in their own repo with their own license terms.
- A config-only repo is something the AStA IT team could actually maintain.
  `vite.config.ts` here already anticipates that hand-over.

Cost: the generic repo must build the config mechanism first, and existing
AStA drafts need a migration (3.3).

### D. No AStA deployment: an AStA brand file for the generic app

The AStA look becomes a JSON file plus logo that a volunteer imports into
`maxstridde.de/mail-builder/` once per browser. Nothing to deploy.

Weaknesses for this use: the Appearance controls stay visible and editable, so
the corporate design is a suggestion; a new volunteer on a new machine starts
with the generic defaults until they find and import the file; and the
friendly Sympa greeting is lost unless the generic app adopts it. Useful as an
interim step or as a way to test the generic app's brand/content split.

### E. Move into the generic repo as a second build target

One repo, `vite build --mode asta`, AStA defaults and logo in a subfolder.
Mechanically the simplest. It would put the AStA logo and texts into an
MIT-licensed repository, and you removed the license from this repo on
2026-07-02, presumably for that reason. The generic repo's own rules also say
not to re-introduce AStA branding. Only viable if AStA explicitly agrees to
the licensing.

### F. Shared core package

Both apps depend on a published or git-referenced package containing the
assembly logic. Solves duplication with considerably more machinery (package
boundary, versioning, two build setups) than option C. Not justified for two
consumers of about a thousand lines.

### G. Retire this app

Archive the repo, redirect the URL to the generic app with a note. Correct if
it turns out nobody uses it.

### Comparison

| | Double work | Migration effort | AStA guardrails | AStA assets kept separate | Handover to AStA IT |
|---|---|---|---|---|---|
| A. Separate, active | high, ongoing | none | yes | yes | hard (full app) |
| A′. Separate, frozen | low | none | yes | yes | hard |
| B. Git fork | medium, at every sync | high | yes | yes | hard |
| **C. Config instance** | **none** | **medium, once** | **yes, if config can hide controls** | **yes** | **easy** |
| D. Brand file | none | low | no | yes | trivial |
| E. Build target | none | medium | yes | **no** | n/a |
| F. Core package | low | high | yes | yes | hard |
| G. Retire | none | none | — | — | — |

---

## 3. Recommended path

### 3.1 Now

1. **Freeze features.** No new functionality in this repo.
2. **Fix section 4.1–4.3** (license contradiction, iframe sandbox, escaping).
   These are small and independent of everything else.
3. **Send the three ready-made improvements upstream** (toolbar buttons,
   unsubscribe fix, source link). They are listed in the generic review too.
4. **Answer the questions in 3.4.** If the answer to the first is "nobody",
   skip to option G.

### 3.2 When the generic app has instance config

Acceptance test for that feature: given an AStA config, the generic app
produces a newsletter equivalent to what this app produces today. Compare the
two HTML outputs for the default state and for one real past issue. What the
config must cover, taken from the real differences between the repos:

| AStA specific | Where it lives today | Needed in generic config |
|---|---|---|
| All default texts, footer, links | `defaultState()` | default values per field |
| Language names fixed to German/English | hardcoded `de`/`en` | default names + lock |
| Brand red `#85152A` | ~20 places in template, CSS, `postProcess` | accent default + lock |
| Stripe `#b03c51` | template | separate token |
| Logo, 300 px, baked into template | 29 KB base64 line in `template.html` | logo file + hide logo controls |
| `<html lang="de">`, `<title>AStA Uni Bonn – Newsletter</title>` | template | language code and title from state |
| Sympa greeting toggle | `buildGreeting`, six fields, two toggles | generic personalized greeting, **or** the conditional as default plain text |
| Export names `asta-newsletter*.{html,json}` | `main.ts` | filename prefix |
| Storage key, page title, OG tags, footer note | `main.ts`, `index.html`, `vite.config.ts` | build-time values |

On the Sympa greeting specifically: the generic app already passes the
conditional through unchanged if it is typed into the plain greeting field,
because `[% IF user.gecos -%] … [%~ END -%]` contains no character that gets
HTML-escaped. So the migration is not blocked on a greeting feature. What
would be lost without one is the UI that hides the syntax from the user.

Then replace this repo's contents with the config layout from option C. Tag
the current commit first (for example `v1-standalone`) so the working
standalone app stays one checkout away.

### 3.3 Draft and saved-state migration

Whoever uses this app has state in `localStorage` under `asta-mail-builder`
and possibly exported `asta-newsletter-draft.json` files with `de*`/`en*` keys
and the six Sympa greeting fields. The generic app uses different keys and a
single greeting per language. Moving without a mapping silently discards that
work, because unknown keys are ignored and missing ones fall back to defaults.

Needed: a one-time translation on import and on first load. The mapping is
mechanical (`deTitle` → `lang1Title`, and so on) except for the greeting,
where `sympaMode` plus two fields must become either the conditional string or
the plain text. With a handful of users, a documented manual step ("export
your draft before date X, re-import after") may be an acceptable substitute.
Ask them.

### 3.4 Questions that decide it

1. **Is this app in use?** By how many people, how often, and has anyone sent
   a real newsletter from it?
2. **Who will maintain it in a year?** You, or the AStA IT team? The
   `vite.config.ts` comment suggests the latter.
3. **Is there, or will there be, an AStA GitHub organization?** If yes, the
   repo should probably move there regardless, and a real GitHub fork becomes
   technically possible, though still not the better structure.
4. **Should volunteers be able to change colors and logo?** If not, the
   generic config needs "hide these controls".
5. **What are the terms for the AStA logo and name?** That decides licensing
   here (4.1) and rules option E in or out.
6. **Does the Sympa toggle matter to users**, or would a pre-filled
   conditional in a plain field be fine?
7. **Does the URL need to stay stable?** `maxstridde.de/asta-mail-builder/` is
   on your personal domain. A hand-over would eventually move it.

---

## 4. Issues in this repo as it stands

Ordered by what I would fix first. Items 4.2–4.6 also exist in the generic
repo; fix them in both while the code is still similar enough to copy.

### 4.1 The license status contradicts itself

Commit `4e07ab2` removed the license files and `a3ed0de` removed the README
section, so the repository is public with **no license**, which legally means
all rights reserved. But:

- `package.json` still says `"license": "MIT"`.
- The JSON-LD block in `index.html:39` links to
  `…/asta-mail-builder/blob/main/LICENSE`, which no longer exists.
- `README.md` (Configuration section) and `CLAUDE.md` (Site footer note) still
  describe a license link and a `__APP_LICENSE_URL__` constant; the code now
  has `__APP_REPO_URL__` instead.

Decide what is intended and make all five places agree. If the code is meant
to be open and only the AStA assets are not, say so explicitly: a license for
the code plus a short notice excluding the logo and name. That split is also
exactly what option C produces naturally.

### 4.2 The preview iframe runs scripts from newsletter content

`marked` passes raw HTML through and the preview iframe (`index.html:226`) has
no `sandbox` attribute, so it shares the page's origin. A `<script>` or an
`onerror` handler inside an imported draft runs with access to everything on
`maxstridde.de`, including the generic app's saved data, because both apps are
served from the same origin. Drafts are explicitly meant to be passed between
people here.

Adding `sandbox="allow-same-origin"` (without `allow-scripts`) blocks script
execution while still letting the page read the iframe's scroll position and
height, which is all `updatePreview` uses.

### 4.3 Escaping and replacement bugs

- **`$` sequences in content.** `replaceSection` uses
  `region.replace('<!-- EDIT -->', newContent)` (`main.ts:125`) with a string
  replacement, in which `$$`, `$&`, `` $` `` and `$'` are special. Here that
  applies to the rendered Markdown of the intro and main text, not only to
  short fields, so ordinary newsletter text is affected: `$$` becomes `$`, and
  `$&` inserts the placeholder text. The generic repo fixed this for sections
  by switching to `slice`; it still has it for tokens. Use `slice` or a
  replacer function everywhere.
- **Quotes in attributes.** `escapeHtml` handles `&`, `<`, `>` but not `"`,
  and is used for `href="…"` values (`main.ts:262`, `:266`, `:267`). A quote in
  a link field ends the attribute.
- **The Sympa placeholder.** `buildGreeting` (`main.ts:167`) replaces the
  literal `[Sympa Name]` once. If the user deletes or mistypes it, the output
  is a conditional whose "named" branch contains no name, with no warning. A
  hint when the placeholder is missing would help. Text typed around it that
  happens to contain `[%` or `%]` would also be interpreted by Sympa.

### 4.4 Template injection is fragile

This is the original mechanism the generic repo replaced, and it is the
strongest technical argument for not maintaining this copy:

- **Duplicate marker names.** `<!-- EDIT Main Content -->` /
  `<!-- Main Content End-->` and `<!-- End of List-->` occur twice each, for
  German and English. Correctness depends on the German replacement happening
  first and consuming the first `<!-- EDIT -->`, after which the loop in
  `replaceSection` skips to the second region.
- **Markers distinguished by whitespace.** The English introduction marker is
  `<!-- EDIT Introduction  -->` with two spaces, and its end marker has three
  trailing spaces. An editor's "trim whitespace" setting or a formatter breaks
  the app.
- **Three replacement strategies** in one function (`main.ts:124–135`): an
  `<!-- EDIT -->` placeholder, a regex for an existing `<ol>`, and a regex for
  an existing Sympa `<p>`. The template therefore contains dummy content
  (`item 1`, a hardcoded greeting) that exists only to be matched and replaced.
- **When English is off**, `<!-- EDIT Main Content -->` only works because the
  English block was stripped before the lookup.

If this repo is kept for any length of time, port the generic repo's
`template.html` marker scheme and `replaceSection`. If option C is coming
soon, do not bother.

### 4.5 Import, restore and overwrite

- Imported and restored state is merged over defaults with no validation
  (`main.ts:467`, `:671`). A non-array `deToc` throws halfway through
  `applyState`, leaving the form half-filled.
- A corrupt value in `localStorage` makes `init()` throw on every load, and the
  app stays broken until the user clears site data manually.
- **Import Draft** replaces all current work without asking. **Reset** asks.
- `copyHtml` does not catch a rejected clipboard write; the user gets no
  feedback.

### 4.6 The embedded logo — verify with real recipients

The logo is a 29.6 KB base64 PNG in the template (about 22 KB decoded). Gmail's
web client and Outlook generally do not display `data:` images in received
mail. Whether Sympa or the sending client converts them to proper inline
attachments I do not know. **Send a test through the real list to a Gmail and
an Outlook address and look.** If the logo is missing there, reference a
hosted copy instead; AStA has a website to host it on.

Size is not a concern here: the logo plus a typical issue stays well under the
roughly 102 KB at which Gmail clips messages. Showing the output size next to
the Copy button would still be a cheap safeguard for long issues.

Also: `src/img/AStA Logo.svg` is not used by the app, only by
`social-preview/og-asta.sh`. It would be clearer under `social-preview/`.

### 4.7 Build and deployment

- `easymde`, `vite` and `typescript` are specified as `"latest"`. Use caret
  ranges so an install cannot jump a major version unnoticed.
- The workflow has no `permissions:` block and depends on a repository setting
  being switched on by hand. The generic repo's workflow declares
  `contents: write` and uses `force_orphan`. Copy it.
- Node 20 in CI is past end-of-life.
- The workflow only builds. There are no tests, and pull requests are not
  checked before merge.
- EasyMDE probably loads Font Awesome from a public CDN by default (it does
  unless `autoDownloadFontAwesome: false` is set, which it is not here).
  **Verify in the Network tab.** For a tool used by a German student body that
  is a data-protection question worth settling.

### 4.8 Documentation drift

- README and `CLAUDE.md` describe four `define` constants including
  `__APP_LICENSE_URL__`; the code has `__APP_REPO_URL__`.
- README says "Live app: deployed automatically" without giving the URL.
- `CLAUDE.md` should be checked against the Sympa toggle added in `c46c60e`.
- Locally the checkout is nested one level deep
  (`asta-mail-builder/asta-mail-builder/`). Harmless, but it means the outer
  folder is not the repository.

### 4.9 Accessibility

Same findings as the generic app: language labels are not associated with
their inputs, table-of-contents rows have no labels and their remove button
has no accessible name, status messages are not announced, and the toggles
express state only through their label text and color.

---

## 5. What is good here and should survive any migration

- **The Sympa greeting UI.** It hides a fiddly conditional behind a
  placeholder and a toggle, and it is the one real piece of product thinking
  that exists only in this repo.
- **The `heading-2` / `heading-3` toolbar.** A simpler answer to the heading
  rule than the warning machinery both repos carry.
- **The unsubscribe-link handling.** A first instance of "empty means hidden",
  which the generic review recommends for every section.
- **The fixed, opinionated scope.** No color picker, no logo upload: for one
  organization with one design that is the right product. The goal of option C
  is to keep that experience for AStA users while deleting the second
  codebase behind it.
