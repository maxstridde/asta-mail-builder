# Show a sample name in the preview instead of the Sympa code

Status: needs-triage
Area: UI

## What

With Sympa on, the preview shows `[% IF user.gecos -%] Hallo [% user.gecos %], …`. Non-technical users may think it's broken.

## Idea
Only the preview iframe renders the greeting as if Sympa had run (e.g. "Hallo Max,"). Copy/Export keep the real Sympa code. `assembleHtml` would take a `preview` flag that `buildGreeting` respects.
