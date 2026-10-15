# Files spec

Source of truth: Figma file "Arca NAS", page **"Bertrand - WIP"**. Read on
2026-10-15. Bertrand approved building from these WIP frames before Seann's
final approval, so expect updates.

| Section | Frame | Node | What it shows |
|---|---|---|---|
| Files / Main screens | Normal browsing (no selection) | 165:2 | Folder "Final Project", nothing selected |
| Files / Main screens | Unprotected (red + yellow) | 99:1093 | Unprotected filter, thesis_draft.pdf selected, Details panel |
| Files / Main screens | Unprotected (red only) | 99:445 | Same, red dots only (not used, see Decisions) |
| Files / Main screens | Storage almost full (over 85%) | 287:2 | Storage bar in FYP/Symbol_1 at 92% |
| Files / File details | Raw photos, Drone, Logs, Dataset, Thesis details | 188:7127 … 188:6362 | Details panel per file |
| Files / Folder views | Research folder, Archive folder, … | 183:4421 … | Inside a folder |
| Files / Navigation – Back and Forward | Returned from Research / Archive | 199:1054, 199:1290 | Back enabled, Forward enabled |
| Files / Navigation – Refresh | Refresh feedback (overlay) | 199:505 | Not used yet (see Decisions) |

Phase 2 (actions and pop-ups) is in "Phase 2: actions" below. Files / Version
history belongs to the Versions screen and is not covered here.

Node IDs change when frames are moved or recreated. Find frames by name.

## Decisions (Bertrand, 2026-10-15)

- **Status dots: red + yellow.** Green = Protected (verified backup copy),
  red = no backup copy, yellow = backup copy exists but is not verified yet.
  Yellow files are still Unprotected.
- **Search** filters the rows of the open folder by name, case-insensitive.
  The item count follows. No results frame exists yet.
- **Grid/list toggle:** removed from the toolbar (2026-10-15).
- **Refresh:** no "Refreshing…" overlay for now; Refresh reloads the mock data.
- **Navigation:** no router. App.tsx keeps the current screen in state.

## Fonts

All text uses FYP styles except where marked **raw**. Space Grotesk weights
are `wght` axis values. Line heights are Figma's (see `src/index.css`).

| Use | FYP style | Color |
|---|---|---|
| "02" | Body | Primary |
| "FILES" | Title | Primary |
| Breadcrumb, summary, legend, counts, types, sizes, dates | Secondary | Secondary |
| STORAGE, usage, column headers, chip label, Download, toolbar text | Secondary | Primary |
| "New" | Secondary | Background |
| File and folder names | Body | Primary |
| Search placeholder | Body | Secondary |
| Details: file name | File_name (16, 500) | Primary |
| Details: labels | Secondary | Secondary |
| Details: values | Secondary | Primary |
| Details: MODIFIED, VERSION, SHA-256 values | Metadata (IBM Plex Mono 14, 500) | Primary |

Uppercase labels are typed in uppercase in Figma (text case "Original").

## Shell differences on Files

- **Top bar:** only the user name and caret on the right (the upload icon was
  removed on 2026-10-15), and a search box on the left: 641.2 × 36 at 293,23, 1px FYP/Border,
  radius 2, padding 7 / 10, gap 15. Search icon 17.2 × 17.2 (`search`), then
  the placeholder "Search files, folders, or keywords..." in Body, FYP/Secondary.
  The user area stays on the right.
- **Sidebar:** 02 FILES is active.
- **Main:** 1180 × 879 (884 × 879 with the Details panel), padding 25 / 35,
  1px FYP/Border line on its right, content on top and the item count at the
  bottom. The file list scrolls inside Main; the page does not grow.
- Strokes are "included in layout" in these frames, like CSS borders.

## Main, top to bottom

Content width 1109 (813 with the Details panel).

### 1. Title (95 high, bottom padding 15, 1px FYP/Border line at the bottom)

- Left (231 × 79): "02", "FILES", then the navigation row at y 169.
- **Navigation row** (18 high; the 24px buttons overflow it by 3 above and
  below): Back, Forward, Refresh, each 24 × 24, 6 apart, starting at x 296.
  - Box: 1px **raw** #BDB9B1 square. Icon: 1.2 stroke, **raw** #242424, round
    caps (exported from 199:133, 199:136, 199:139).
  - Disabled (no history): opacity 0.3.
- **Breadcrumb:** starts 15 after the Refresh button (x 395), gap 10:
  "Home / Projects / Final Project". Separators are "/" in the same style.
- Right, aligned to the bottom (240 × 56, gap 5): "STORAGE", a usage row
  ("205 GB / 250 GB" … "82%", space-between), and a 240 × 10 bar: track
  FYP/Secondary, fill FYP/Primary, or **FYP/Symbol_1 above 85%** (287:2:
  "230 GB / 250 GB", 92%).

### 2. Toolbar (61 high, padding 13 / 0, line at the bottom)

- Left, gap 50:
  - **New:** 72 × 34, fill FYP/Primary, radius 2, padding 8 / 10, gap 10, plus
    icon 13 × 13 and "New", both FYP/Background.
  - **Download:** icon 15 × 15, gap 10, "Download". Opacity 0.45 when nothing
    is selected.
- The grid/list toggle on the right was removed (2026-10-15).

### 3. Summary row (45 high, padding 13 / 0, gap 10, line at the bottom)

- Normal: "2 folders · 5 files", then the legend: dot 8 × 8, gap 10, text.
  Protected (**raw** #4E9B66, token `status-online`), "No verified copy"
  (FYP/Symbol_1), "Pending verification" (FYP/Symbol_2).
- **Unprotected filter** (row is 61 high): a chip first: 144 × 34, fill
  FYP/Selected, radius 2, padding 8 / 10, gap 10: red dot, "Unprotected",
  "×" (clears the filter). Then "Showing 5 of 128 files ·", then
  "4 no backup copy" (red dot) and "1 pending verification" (yellow dot).
  The filtered list shows unprotected files from every folder, no folders.

### 4. File list

- **Header row:** 51 high, padding 15 / 11.5, gap 45, line at the bottom.
  Columns: checkbox (17), NAME + caret (fills the rest), TYPE (50), SIZE (65),
  MODIFIED + caret (150), menu (3).
- **Rows:** 37 high, padding 8 / 11.5, gap 45, line at the bottom.
  - Checkbox 17 × 17; checked: 18 × 18 filled box with a check.
  - Status dot 8 × 8 at x 48, y 15 inside the row (files only).
  - Icon 20 × 20 box, then the name 25 to the right: folder 16.8 × 14.7,
    file 15 × 19 (CSV and others), image (PNG), text (TXT), PDF, archive
    (ZIP, 20 × 16).
  - TYPE: "Folder" or the extension. SIZE: "—" for folders. MODIFIED:
    "29 Sep 2026  14:21" (two spaces before the time).
  - "⋮" 3 × 14, FYP/Primary, opens the row menu.
  - Click areas (not drawn; Bertrand, 2026-10-15): the checkbox and "⋮" each
    take a block the full row height, out to the table edge and halfway into
    the next column (51 and 37 wide), so a near-miss does not open the file.
  - **Selected row:** fill FYP/Selected and a checked checkbox.
- **Scrollbar** (when the list overflows): 13 wide, thumb 8 wide, radius 4,
  FYP/Secondary.

### 5. Count (bottom of Main, at y 919)

"7 items", and "1 selected" 26 to the right when something is selected.
Both Secondary, FYP/Secondary.

## Details panel (296 × 879 at 1144,83)

- Fill FYP/Background, padding 15 / 25, gap 10. Opens when a file row is
  clicked; "×" (Body, FYP/Primary) closes it.
- **Header** (line at the bottom, padding bottom 15): icon 24 × 30.4 in
  FYP/Symbol_1 (PDF icon for PDFs, plain file icon otherwise), name, then
  "<TYPE> File".
- **General** (line at the bottom, padding bottom 15, gap 5): LOCATION, SIZE,
  MODIFIED, UPLOADED BY, VERSION. Each field: label, gap 5, value.
- **Protection** (line at the bottom, padding bottom 15, gap 5): PROTECTION
  (dot + Protected/Unprotected), REASON, BACKUP COPY, COMPRESSION, SHA-256,
  VERIFICATION.

| File | Protection | Reason | Backup copy | Compression | Verification |
|---|---|---|---|---|---|
| dataset_2026.csv | Unprotected (red) | Backup storage full | None | — | Not verified |
| thesis_draft.pdf | Unprotected (yellow) | Verification pending | Stored, compressed | 1.40× (120 MB → 86 MB) | Pending |
| drone_scan.png | Protected (green) | — | Stored | — | Verified |

## Known differences between frames

- Details LOCATION differs between frames ("/ Research / Datasets",
  "/ Projects / Thesis", "/ Research") while the list shows every file in
  "Final Project". The code shows the real folder path of the mock file.
- drone_scan.png is Protected but its SHA-256 is "–" in 188:6621. A file can
  only be Protected after its checksum is verified, so the mock has a
  checksum for every file with a backup copy.
- The large Details icon is red (FYP/Symbol_1) for every type, even PNG and
  CSV. Colour per file type is still open (docs/design-ideas.md).
- In 99:1093 the header row is 783 wide and the rows 800, with a fake
  scrollbar next to five rows. The code keeps header and rows the same width
  and shows the scrollbar only when the list overflows.
- In the Research folder view the last breadcrumb reads "Final Project /
  Research" as one text. The code uses the same separator spacing everywhere.

## Not drawn yet

- Sorting by NAME / MODIFIED (the carets are drawn, the behavior is not).
- Folder details, search results, empty folder states beyond 188:20157,
  grid view.

## Phase 2: actions

Flows follow Wir's prototype connections on the WIP frames: "⋮" opens the
row menu, New opens the New menu, the toolbar Download opens the download
dialog for the selection, and each menu item opens its dialog.

### Menus

- **Row menu** (188:12332): 196 wide, under the row, 8 from its right edge.
  FYP/Background, 1px FYP/Border, padding 12 / 16. Items 32 high, icon 15,
  gap 10, Secondary / Primary: Download, View Versions, Rename, Move; then
  Delete (40 high, 1px FYP/Border line on top, text FYP/Symbol_1, trash icon
  on a FYP/Symbol_1 square as drawn). Folders get the same menu (Bertrand,
  2026-10-15). **View Versions is disabled** until the Versions screen exists.
- **New menu** (179:1008): 200 × 99 at 6 below the New button, radius 2.
  "New folder" (49 high, line under it) and "Upload files" (48), padding 15.

### Dialogs (all)

- 440 / 480 / 520 / 640 wide, FYP/Background, 1px FYP/Border, radius 2,
  padding 25, gap 15, centered over FYP/Primary at 60%.
- Title in Header (24, 600, upper case, line height 31) with "×" on the right.
- Buttons: Button style (15, 600, letter spacing 0.5, title case, line height
  19), padding 8 / 10, radius 2. Secondary: 1px FYP/Border. Primary: fill
  FYP/Primary, text FYP/Background, opacity 0.4 when disabled. Danger
  ("Cancel upload"): 1px FYP/Symbol_1, text FYP/Symbol_1.
- Footer: note in Secondary / FYP/Secondary on the left, buttons on the right.
- Escape and "×" close; focus moves into the dialog and back to the button
  that opened it (or opened its menu); Tab stays inside.

| Dialog | Frame | Notes |
|---|---|---|
| New folder | 179:866 | "Folder name", default "Untitled folder", note "In / <path>", Cancel / Create |
| Rename | 179:882 | "Name", note "In / <path>", Cancel / Rename (disabled until the name changes) |
| Move to | 179:915 | Path row, folder rows 37 high (selected: FYP/Selected), "current folder" tag, note "To / <path>", Cancel / Move Here |
| Delete file / folder | 179:899 | "Delete “name”?", red info box, Cancel / Delete |
| Download file | 188:9157 | One file, note "1 file · <size>", Cancel / Download |
| Download N files | 179:944 | Several items as one ZIP, note "<total> in total", Cancel / Download ZIP |
| Upload files | 179:175, 179:850, 179:482 | Empty, dragging, ready (list with ×, "Upload N files") |
| Not enough space | 179:990 | Usage bar in FYP/Symbol_1, OK |
| File already exists | 179:974 | Cancel / Keep Both / Replace |
| Upload progress | 179:811 | Bars FYP/Primary, "Uploaded · backup in progress", Cancel upload / Done |

Decisions (Bertrand, 2026-10-15):

- **Names:** an empty name disables the button; a name already used in that
  folder gets " (1)", " (2)", … added (also for Move and Keep Both).
- **Move** opens in the item's own folder. Click selects a folder,
  double-click or → opens it, the path row goes up. With nothing selected,
  Move Here moves into the folder shown.
- **Delete** keeps the backup copy, and a file can be restored only once;
  after that restore its backup copy is removed. The info box says "You can
  restore this file only once." and "Its backup copy is kept until you
  restore it. After that, the copy is removed from backup storage." A file
  with no backup copy says "This file has no backup copy." and "It cannot be
  restored after you delete it." The 179:899 frame still says "Use it
  wisely."
- **Download** does not transfer anything yet (no API); the button closes the
  dialog.
- **File already exists → Cancel** returns to the file list of the Upload
  dialog, so the file can be removed there.

### Upload tray (287:775, 291:5604, 291:5974)

- Shown when the progress dialog is closed with × while files are still
  uploading. 400 wide, docked bottom-right right above the footer, 1px
  FYP/Border on top and left only, padding 20, gap 10.
- Header "UPLOADING X OF N" and a 15 × 15 caret button (˅ collapse, ˄
  expand). No × while uploading.
- List: rows 46 high (name, status, 4 high bar in FYP/Symbol_1 on
  FYP/Selected), at most three rows, then it scrolls (thumb 8 wide, 6 from
  the list, FYP/Secondary, radius 4). Order: Uploading, Waiting, Uploaded.
  Status text: "Uploading 45%", "Waiting", "Uploaded".
- "Cancel upload" (danger button) under the list. Collapsed: header only (59
  high).
- When every file is done: "N FILES UPLOADED", "×", and "Backup
  verification is in progress." (95 high).
- Uploaded files appear in the list as Pending verification (yellow), never
  Protected.

### Simulation (mock only)

- Uploads run one file at a time, about 2.5 s each, in `src/mocks/files.ts`;
  they keep running while the Files screen is open.
- Not enough space compares the chosen files with 250 − 205 GB free, so it
  only shows for more than 45 GB of files.
- The storage bar does not change after uploads or deletes.
- New items are listed after the existing ones (folders first); in the frames
  new rows sit in the middle of the list.