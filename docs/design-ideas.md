# Design ideas

Write screen ideas here before asking Claude to draw them.
Free format: what it contains, element order, references to similar screens.

## To-do

| Status | Item | Screen | Owner | Notes |
|---|---|---|---|---|
| Open | Footer uptime ("67D 06H 07M") does not match the System card ("12 days") | All (shared footer) | Seann | Footer comes from Main Page; fix there so every screen inherits it |
| Waiting for answer | "Pop up all function": which actions open a pop-up? | Files | Bertrand → team | Asked the team; do not draw until answered |
| Planned | Drag and drop upload through the New button | Files | Bertrand | Exact behaviour still to confirm (pop-up with drop zone vs. dropping on the button) |
| In Figma WIP | Account dropdown under the user name (top right) with Log out | All (shared topbar) | Bertrand | Approved by the team |
| Open | Colour styles per file type for the large icon in the details panel | Files | Seann | Only PDF (red, Symbol_1) exists; other types use the plain file icon until then |
| Open | Choose red-only or red + yellow status dots | Files, Dashboard | Team | Yellow = backup copy exists but not verified yet |
| Decided | Sidebar bottom-left stays empty | All | — | No user card there |
| Decided | UI says "Backup" instead of "Redundant" | All | — | Also in CLAUDE.md label rules |

## Screen: Dashboard

- Status: in Figma WIP ("Bertrand - WIP": Dashboard – State A / State B)
- Contents: greeting + status, unprotected banner (only when protection < 100%),
  protection (with last integrity check), storage savings, primary/backup
  storage bars, compression, system, unprotected files preview.
- Notes:
  - "View all in Files →" opens Files filtered to Unprotected (dot per file),
    not just sorted.

## Screen: Files – Unprotected filter

- Status: in Figma WIP ("Files – Unprotected (red only)" and
  "Files – Unprotected (red + yellow)")
- Contents: Main Page Files layout, "Unprotected ×" filter chip, status dot per
  row, details panel with Protection section (status, reason, backup copy,
  compression, SHA-256, verification) and actions.

## Screen: (name)

- Status: idea / planned / in Figma WIP / reviewed
- Contents:
- Notes:
