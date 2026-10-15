# Dashboard spec

Source of truth: Figma file "Arca NAS", page **"Bertrand - WIP"**. Last
updated 2026-10-08.

| Frame | Node | What it shows |
|---|---|---|
| Dashboard – State A | 99:2 | Everything protected |
| Dashboard – State B | 99:269 | Backup storage full, 170 GB unprotected |
| Dashboard – Account menu open | 102:1502 | State A with the user dropdown open |

- Status: drawn on the WIP page. The shell (sidebar, top bar) is copied from
  Seann's Main Page (54:133); the content area is new and still waits for
  Seann's review.
- Team decision (Bertrand and Wir, 2026-10-08): the Dashboard has no search box
  and no footer. The footer's system status moved to the bottom of the sidebar
  (trial, may be reverted), and "ARCA / PRIVATE DIGITAL ARCHIVE" was dropped
  because the sidebar already shows it. Whether Files keeps a search box is up
  to Seann.
- Node IDs change when frames are moved or recreated. If an ID is missing, find
  the frame by name.

## Fonts

All text uses FYP styles except where marked **raw**. Space Grotesk is a
variable font in Figma, so the real weight is the `wght` axis value, not the
style name (see `src/index.css`).

| FYP style | Font | Size | Weight | Case |
|---|---|---|---|---|
| Title | Space Grotesk | 32 | 700 | UPPER |
| Body | Space Grotesk | 16 | 400 | as typed |
| Secondary | Space Grotesk | 14 | 400 | as typed |
| System_Data | IBM Plex Mono | 16 | 500 | UPPER |

Line height is "auto" everywhere, which is `normal` in CSS.

## Frame and shell

The frame is 1440 × 1024 with a fill of FYP/Background.

### Sidebar (`Frame 1`)

- **Box:** 260 × 1024 at 0,0 (full frame height). Vertical auto layout with gap 30 and padding
  30 (top), 0 (right), 330 (bottom), 30 (left).
- **Colors:** FYP/Background fill and a 1px FYP/Primary line on the right.
- **Logo:** 149.9 × 40.7 at 31,30, color #111111.
- **Tagline:** "PRIVATE DIGITAL ARCHIVE" at 30,71, **raw** IBM Plex Mono
  Regular 12px uppercase, color #000000, exactly as in Seann's Main Page
  (no FYP style; asked Seann whether it should use a guideline style).
- **Separator:** one 220px FYP/Border line between the logo block and the nav
  (y 119). There is no other separator.
- **Nav items:** only three (team decision, 2026-10-07). Recent and Favorites
  move into the Files screen, Storage is already on the Dashboard, and Users,
  Settings, and Shared are removed.
  - Icon at x≈31, about 17px, color #111111.
  - Number at x 77 in System_Data, FYP/Secondary.
  - Label at x 127 in System_Data, **raw** #000000.
  - One group, no separator line between items (team decision, 2026-10-08).
    Item tops: 01 HOME y149, 02 FILES y199, 03 VERSIONS y249 (50px apart).
- **Active item** (new; Seann's Main Page has no active state):
  - Absolute frame 259 × 44 at x 0, vertically centered on the item.
  - Fill FYP/Selected, with a 6 × 44 FYP/Primary bar on its left edge.
  - Dashboard → 01 HOME is active.
- **Status** (bottom-left; replaces the earlier "stays empty" decision):
  - Absolute frame at x 30, 30 from the bottom of the sidebar (y 959, 141 × 35).
  - Vertical, gap 5. Line 1: status dot and "SYSTEM ONLINE", gap 13. Line 2:
    "UPTIME 67D 06H 07M", padding-left 20 so it lines up with "SYSTEM ONLINE".
  - Text **raw** Space Grotesk 12px, weight 400, color FYP/Secondary, exactly
    as the footer in Seann's Main Page (no FYP style; asked Seann).
  - Status dot 7 × 7, **raw** #4E9B66.
  - In code the sidebar is sticky and as tall as the window, so the status
    stays visible while the page scrolls.

### Top bar (`Frame 5`)

- **Box:** 1180 × 83 at 260,0. Horizontal auto layout, aligned right, padding
  23 / 33 / 23 / 33. FYP/Background fill, 1px FYP/Border line at the bottom.
- **User area (right, the only item):**
  - Gap 25.
  - Bell icon (15 × 19.2).
  - "Seann" in Body, FYP/Primary.
  - Caret 8.8 × 4.4 in FYP/Primary.
  - Clicking it opens the account menu.

## Content area (`Main`)

`Main` is 1180 × 942 at 260,83, with fill FYP/Background. It uses vertical auto
layout with padding 25 / 35 / 25 / 35. The content column inside is 1110 wide.

Blocks are stacked with gap 0. Every block has:
- padding 15 (top), 0 (right), 15 (bottom), 0 (left)
- a 1px FYP/Border line at the bottom

Two-column blocks are horizontal with gap 50, which makes each column 530 wide.
Inside a column, items are vertical with gap 5.

### 1. Title

- Bottom padding 15.
- "01" in Body, FYP/Primary.
- "DASHBOARD" in Title, FYP/Primary.
- Greeting in Secondary, FYP/Secondary:
  - State A: "Good morning, Seann. All files are protected."
  - State B: "Good morning, Seann. 170 GB needs attention."
  - Time of day: 05:00–11:59 morning, 12:00–16:59 afternoon,
    17:00–04:59 evening.

### 2. Warning banner (only when protection < 100%)

- **Outer block:** padding 15 top and bottom.
- **Banner:**
  - Horizontal, space-between, padding 8 / 10 / 8 / 16.
  - Fill FYP/Selected, 6px FYP/Symbol_1 line on the left edge only.
- **Message:** "170 GB Unprotected — no verified backup copy" in Body,
  FYP/Primary.
- **Link:** "View unprotected data →" in Secondary, FYP/Primary, underlined.
  It goes to Files filtered to Unprotected.

### 3. Overview (two columns)

| Column | Label (Secondary, Primary) | Value (Title, Primary) | Sub-lines (Secondary, Secondary) |
|---|---|---|---|
| Protection | PROTECTION | A: 100% · B: 79.27% | "612 / 612 GB Protected" · B: "650 / 820 GB Protected"; then "Last integrity check: 2 hours ago · 0 errors" |
| Storage savings | STORAGE SAVINGS | A: 321 GB · B: 150 GB | "Compression ratio 2.10×" · B: "1.30×" |

### 4. Capacity (two columns)

Each column, top to bottom:
- Label in Secondary, FYP/Primary.
- A usage row, space-between: used amount and percent, both Secondary,
  FYP/Primary.
- A 530 × 10 bar: track FYP/Secondary, fill FYP/Primary, fill width = percent.

| Column | Label | State A | State B |
|---|---|---|---|
| Primary storage | PRIMARY STORAGE | 612 GB / 1000 GB · 61% | 820 GB / 1000 GB · 82% |
| Backup storage | BACKUP STORAGE | 291 GB / 500 GB · 58% | 500 GB / 500 GB · 100% · Full, with the bar fill in FYP/Symbol_1 |

### 5. Details (two columns)

Each column has a label, then key/value rows (space-between). Keys are
Secondary in FYP/Secondary; values are Secondary in FYP/Primary.

- **COMPRESSION:**
  - Original protected: 612 GB (B: 650 GB)
  - Physical backup: 291 GB (B: 500 GB)
  - Compression ratio: 2.10× (B: 1.30×)
  - Storage savings: 321 GB (B: 150 GB)
- **SYSTEM:**
  - CPU: 14%
  - RAM: 3.8 / 32 GB
  - Uptime: 12 days

### 6. Unprotected files

- **Heading row:** "UNPROTECTED FILES" (Secondary, Primary) on the left. In
  State B, "View all in Files →" (Secondary, Primary, underlined) on the right.
- **State A:** one line "All files are protected. Nothing to fix." in
  Secondary, FYP/Secondary.
- **State B:** a table.
  - Header: padding 15 / 11.5, gap 45, columns NAME / TYPE / SIZE / REASON in
    Secondary, FYP/Primary.
  - Rows: padding 8 / 11.5, gap 45, a 1px FYP/Border line at the bottom (none
    on the last row).
  - Column widths: NAME fills the rest, TYPE 50, SIZE 65, REASON 250.
  - Row text: name in Body, FYP/Primary; other cells in Secondary,
    FYP/Secondary.
  - Shows only the 3 largest unprotected files, so the Dashboard height stays
    fixed however many files are unprotected (2026-10-08). The full list,
    including "Verification pending" files, is behind "View all in Files →".

| Name | Type | Size | Reason |
|---|---|---|---|
| dataset_2026.csv | CSV | 48.2 GB | Backup storage full |
| raw_photos.zip | ZIP | 37.5 GB | Backup storage full |
| server_logs.txt | TXT | 26.1 GB | Backup storage full |
| drone_scan.png | PNG | 1.8 GB | Backup storage full |
| thesis_draft.pdf | PDF | 120 MB | Verification pending |

## Account menu

- **Position:** 200 wide, right edge aligned with the user area, top at y 70.
- **Box:** fill FYP/Background, 1px FYP/Border outline, radius 2.
- **User section:** padding 15, gap 5, 1px FYP/Border line at the bottom.
  "Seann" in Body, FYP/Primary, then "Administrator" in Secondary,
  FYP/Secondary.
- **Log out row:** padding 15, gap 10. A 15px log-out line icon (FYP/Primary,
  stroke 1.25), then "Log out" in Secondary, FYP/Primary. The icon is exported
  from the "Log out icon" node in frame 102:1502 as `<Icon name="logout" />`.

## Rules behind the UI

- Protection % = verified protected original bytes / total original bytes.
  Compressed size never counts toward it.
- The banner and the red backup bar appear only when protection < 100% or
  backup storage is full.
- A file is Unprotected until its backup copy has been verified. That covers
  both "Backup storage full" and "Verification pending".
- The UI says "Backup", never "Redundant", "RAID", or "Mirror".

## Open items

- **Raw colors in the shell** (from Seann's Main Page, not FYP styles):
  - nav labels and tagline #000000
  - status dot #4E9B66
- **Sidebar uptime:** "67D 06H 07M" does not match the System card ("12 days").
- **Red vs. red + yellow status colors:** not decided yet (see
  docs/design-ideas.md).
- **Icons:** sidebar and top-bar icons are exported from Seann's Main Page into
  `src/components/icons.tsx`. Use `<Icon name="home" />`; the names are home,
  files, versions, search, bell, and caret.
