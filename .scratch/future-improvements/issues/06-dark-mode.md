# Test and tune dark mode

Status: needs-triage
Area: Template

## What

Gmail and Outlook apps recolour mails in dark mode on their own (partial or full inversion). The red title (#85152A) and the grey ToC box (#eeeeee) are most at risk.

## Idea
Test on a phone in dark mode (Gmail app, Outlook app, Apple Mail). Only then decide on `@media (prefers-color-scheme: dark)` rules or colour tweaks. Apple Mail respects the existing `color-scheme` meta.
