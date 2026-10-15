# Design ideas

Write screen ideas here before asking Claude to draw them.
Free format: what it contains, element order, references to similar screens.

## To-do

| Status | Item | Screen | Owner | Notes |
|---|---|---|---|---|
| Open | Footer uptime ("67D 06H 07M") does not match the System card ("12 days") | All (shared footer) | Seann | Footer comes from Main Page; fix there so every screen inherits it |
| In Figma WIP | Pop-ups: every button opens a pop-up (Wir, 2026-10-07). Done: Upload (empty, dragging, ready, uploading), New menu (New folder / Upload files), New folder. Row y 2448 on the WIP page | Files | Bertrand | Own pop-up style (approved by Bertrand, waiting for review): FYP colors and fonts, 1px FYP/Border, radius 2, padding 25, dimmed background. Upload uses a button, not auto-upload |
| In Figma WIP | Pop-ups: Delete, Rename, Move, Download (several files as ZIP), File already exists (Cancel / Keep Both / Replace), Not enough space | Files | Bertrand | Row y 3672 on the WIP page. Delete says the backup copy is kept (decided 2026-10-08). Single-file download needs no pop-up |
| Open | Restore from backup pop-up | Recovery | Bertrand | Draw with the Recovery screen. Deleted files keep their backup copy, so Recovery can restore them, but only ONCE: highlight "You can restore this file only once." |
| Idea | Toast notifications instead of pop-ups for success and errors ("Folder created", "3 files uploaded", "Upload failed") | All | — | Not drawn yet |
| Decided | Share is cancelled | Files | — | Removed from the toolbar and details panel in the WIP frames |
| Decided | Toolbar: New and Download only; the Upload button is removed because New → Upload files does the same | Files | — | Download works on the checked files. Upload uses a button after choosing files (Wir chose option B, 2026-10-08) |
| Open | Grid/list view toggle: draw the grid view, or remove the toggle | Files | Seann | Skipped for now; Files is Seann's screen |
| In Figma WIP | Account dropdown under the user name (top right) with Log out | All (shared topbar) | Bertrand | Approved by the team |
| Open | Colour styles per file type for the large icon in the details panel | Files | Seann | Only PDF (red, Symbol_1) exists; other types use the plain file icon until then |
| Decided | Red + yellow status dots (Bertrand, 2026-10-15) | Files, Dashboard | Team | Yellow = backup copy exists but not verified yet; still Unprotected. Used in the Files code; the Dashboard still shows no dots |
| Decided | Sidebar bottom-left stays empty | All | — | No user card there |
| Waiting for answer | Tagline and footer text are raw 12px in Seann's Main Page; the guideline's smallest style is 14px | All (shared shell) | Seann | Kept exactly like Seann's (12px, no style) until he answers |
| Done | Sidebar: 01 Home, 02 Files, 03 Versions in one group, no separator line | All (WIP frames) | Bertrand | Applied to all five WIP frames on 2026-10-08 |
| Decided | No quota or user-management UI; everyone gets the same quota | — | — | Admin screen dropped from CLAUDE.md |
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
