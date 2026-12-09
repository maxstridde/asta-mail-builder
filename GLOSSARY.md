# AStA Mail Builder

A tool for AStA Uni Bonn members to write an email in Markdown and get ready-to-send HTML in the AStA corporate design.

## Language

**Mail type**:
A kind of email the tool is set up for, e.g. the monthly newsletter of the Öffentlichkeitsreferat or the chair's mail to all students. More may follow (e.g. one per Referat).
_Avoid_: template (that word means the HTML template), mode

**Draft**:
The complete set of field values of one email, exported and imported as a JSON file.
_Avoid_: savestring, save file, state

**Draft name**:
The title the user gives the Draft they are working on, e.g. "Newsletter Dezember 2026". Exported files are named after it.
_Avoid_: version title, file name

**Table of contents (ToC)**:
The box near the top of the email that lists its Topics.

**Topic**:
One entry in the table of contents.
_Avoid_: Top, ToC item

**Footer**:
The grey area at the very bottom of the email, below the content, made up of Footer blocks.

**Footer block**:
One reorderable piece of the Footer: a piece of text, a link, an email address or a phone number.
