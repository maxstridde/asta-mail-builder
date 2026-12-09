# More room for the text on phones

Status: needs-triage
Area: Template

## What

On narrow screens the white card is 90% wide with a 40px margin. A full-width card with less padding would give the text more room. 15px body text is below the common 16px mobile minimum.

## Idea
Adjust the `@media (max-width:600px)` rules in `src/template.html`: card 100%/no outer margin or small margin, `td.content` padding ~16px, body 16px. Keep the PDF export's forced rules in `exportPdf()` in sync.
