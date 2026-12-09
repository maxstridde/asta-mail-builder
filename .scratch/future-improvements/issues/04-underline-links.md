# Underline links in the text

Status: needs-triage
Area: Template

## What

Body links are red with `text-decoration:none`. Readers who don't see colour well may miss them (WCAG 1.4.1: colour must not be the only cue). Footer links are already underlined.

## Idea
Change the inline style in `postProcess()` to `text-decoration:underline`.
