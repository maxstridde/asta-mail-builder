# Mark the German and English halves with lang attributes

Status: needs-triage
Area: Template

## What

Screen readers pick pronunciation from `lang`. Wrap each language block in an element with `lang="de"` / `lang="en"` (and set `<html lang="de">`).

## Idea
In `buildLanguageBlock()`, wrap the output in `<div lang="…">`.
