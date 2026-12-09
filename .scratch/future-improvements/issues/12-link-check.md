# Warn about broken links before copying

Status: needs-triage
Area: UI

## What

Warn, like the H6 warning, when a link is empty (`[text]()`), has no scheme (`www.…`, `asta-bonn.de`), or uses `http://`. Advisory only: yellow buttons + confirm before copy/export, reusing the `editorsWithWarning` mechanism.
