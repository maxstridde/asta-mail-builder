# Inbox preview text (preheader)

Status: needs-triage
Area: Template + UI

## What

Mail apps show the first text of a mail next to the subject in the inbox list. Today that is "english version below", or with Sympa on, the raw greeting code `[% IF user.gecos -%] …`.

## Idea
A Draft field "Preview text" (near the title) rendered as a hidden preheader at the top of the content: a `<div>` with `display:none; max-height:0; overflow:hidden; mso-hide:all` plus filler (`&zwnj;&nbsp;`) so no body text leaks into the preview.
