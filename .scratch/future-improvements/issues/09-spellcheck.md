# Browser spell check in the editors

Status: needs-triage
Area: UI

## What

EasyMDE is created with `spellChecker: false` and CodeMirror's default input, so the browser's own spell check doesn't run. Helps especially with German text.

## Idea
`new EasyMDE({ …, spellChecker: false, nativeSpellcheck: true, inputStyle: 'contenteditable' })`. Check that `linkOnPaste` and the closebrackets addon still work with contenteditable input.
