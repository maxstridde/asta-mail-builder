# Check the logo shows in Gmail and Outlook

Status: ready-for-human (Gmail done, Outlook open)
Area: Template

## What

The logo is a base64 `data:` image inside the HTML. Gmail does not display `data:` images. The chair's last mail had the logo as a `cid:` attachment because Samoware converted it. Thunderbird may convert `data:` images to attachments when sending, but this is unverified.

## Check
Send a test from Thunderbird (as in the send instructions) to a Gmail address and to the uni webmail. Does the logo appear?

## If it does not
Host the logo as a file on the GitHub Pages site (`public/`) and reference it by absolute URL. Downside: remote images are blocked by default in some clients until the reader allows them.

## Either way
The `alt` text should read "AStA Universität Bonn", so a blocked image still names the sender.

## Comments

2026-12-09: Sent from Thunderbird to Gmail: the mail and logo look fine (Thunderbird sends the logo as an attachment). The attachment had a random name; fixed with `filename=AStA-Logo.png` in the data URI (see `docs/template-notes.md`). Outlook and the uni webmail are still to check.
