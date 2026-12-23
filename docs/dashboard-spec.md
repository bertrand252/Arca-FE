# Dashboard spec

Source of truth: Figma file "Arca NAS", page **"Bertrand - WIP"**. Last
updated 2026-10-15.

| Frame | Node | What it shows |
|---|---|---|
| Dashboard – State A | 99:2 | Everything protected |
| Dashboard – State B | 99:269 | Backup storage full, 170 GB unprotected (the code shows about 86 GB: it counts the Files mock, 2026-10-29) |
| Dashboard – Account menu open | 102:1502 | State A with the user dropdown open |

- Status: drawn on the WIP page. The shell (sidebar, top bar, footer) was
  copied again from Seann's Main Page on 2026-10-15; the content area is new
  and still waits for Seann's review.
- The Dashboard has no search box (team decision, 2026-10-08). The 2026-10-08
  "no footer" decision is reversed: the footer is back at the bottom of the
  page with the system status, and the status is no longer in the sidebar
  (Seann, 2026-10-15). Whether Files keeps a search box is up to Seann.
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

Line height is "auto" everywhere. Chrome's `normal` rounds some of these to a
different height than Figma (e.g. Body 21 instead of 20), so `src/index.css`
sets the Figma heights: Title 41, Body 20, Secondary 18, System_Data 21.

## Frame and shell

The frame is 1440 × 1024 with a fill of FYP/Background.

Figma strokes in these frames are "included in layout": a 1px line adds 1px
to the box and pushes the content, exactly like a CSS border. Use plain CSS
borders; do not subtract them from the padding.

### Sidebar (`Frame 1`)

- **Box:** 260 × 962 at 0,0. It ends where the footer starts. Vertical auto
  layout, gap 30, padding 30 (top), 0 (right), 330 (bottom), 30 (left).
- **Colors:** FYP/Background fill and a 1px FYP/Primary line on the right.
- **Not sticky.** In code it is as tall as the content row and scrolls with
  the page.
- **Logo block (`Title Card`):** 199 × 57 at 30,30, padding bottom 5, 1px
  FYP/Border line at the bottom. Inside, with no gap:
  - Logo 152 × 37, FYP/Primary. It is its own vector (`ArcaSidebarLogo`),
    not the Login logo scaled: the padlock is 41.35 × 37 and the letters are
    narrower.
  - Tagline "PRIVATE DIGITAL ARCHIVE" at 30,67, 152 × 14, **raw** IBM Plex
    Mono Regular 11px, text case Upper, FYP/Primary (no FYP text style).
- **Nav (`Contents`):** starts at y 117 (30 + 57 + 30). Items are 21 high
  and 30 apart: item tops 117, 168. Inside an item: horizontal, gap 30,
  vertically centered: icon (home 16 × 18, files 17 × 15, #111111 raw),
  number (20 wide, System_Data, FYP/Secondary), label (System_Data, **raw**
  #000000). Only 01 HOME and 02 FILES, one group, no separator line between
  them. 03 VERSIONS was removed: Versions merged into Files (Seann,
  2026-10-29); the Dashboard frames on "Bertrand - WIP" still show it.
- **Active item:** absolute frame 259 × 44 at x 0, y = item top − 11 (106 for
  HOME). Fill FYP/Selected, with a 6 × 44 FYP/Primary bar on its left edge.
  Dashboard → 01 HOME is active.

### Top bar (`Frame 5`)

- **Box:** 1180 × 83 at 260,0. Horizontal auto layout, aligned right, padding
  23 / 33 / 23 / 33. FYP/Background fill, 1px FYP/Border line at the bottom.
- **User area (right, the only item):** "Seann" in Body, FYP/Primary, then
  the caret 9 × 4 (gap 15, the library's since 2026-10-29). Before them, the
  upload icon 15 × 19, gap 25: removed on 2026-10-15, back on 2026-10-29 to
  match Seann's frames (247:1362 has it). On the Dashboard it opens Files
  with the Upload dialog. No bell.
  - Clicking the name opens the account menu.

### Footer (`Footer`)

- **Box:** 1440 × 62 at 0,962, full width under the sidebar and the content.
  Not sticky: it sits after the content, and at the bottom of the window when
  the page is shorter than the window.
- Horizontal auto layout, padding 18 / 30 / 28 / 30, vertically centered,
  left and right groups spread to the edges. FYP/Background fill, 1px
  FYP/Border line on top.
- **Left (gap 17):** "ARCA", "/", "PRIVATE DIGITAL ARCHIVE".
- **Right (gap 13):** status dot 7 × 7 (**raw** #4E9B66), "SYSTEM ONLINE",
  "|", "UPTIME 67D 06H 07M".
- **Text:** **raw** Space Grotesk 12px, wght 400, letter spacing 0,
  FYP/Secondary, 15 high (no FYP text style).

## Content area (`Main`)

`Main` is 1180 × 880 at 260,83, with fill FYP/Background. It uses vertical auto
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

- **Raw values in the shell** (from Seann's Main Page, not FYP styles): nav
  labels #000000, status dot #4E9B66, sidebar tagline 11px IBM Plex Mono,
  footer text 12px Space Grotesk.
- **Footer uptime:** "67D 06H 07M" does not match the System card ("12 days").
- **Red vs. red + yellow status colors:** not decided yet (see
  docs/design-ideas.md).
- **Icons:** sidebar and top-bar icons are exported from Seann's Main Page into
  `src/components/icons.tsx`. Use `<Icon name="home" />`; the shell uses home,
  files, search, caret, and logout.
