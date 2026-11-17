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

Phase 2 (actions and pop-ups) is in "Phase 2: actions" below. Seann's newer
frames on **"Main Page"** (section "Website", read on 2026-10-29) add the
FILES / VERSIONS sub-page, the Sort menu, the fixed row menu, and an icon
library; see "Phase 3" at the end. Versions is no longer a separate screen
(Seann, 2026-10-29).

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

(Superseded where "Phase 3" says so: Files follows Seann's frames since
2026-10-29.)

- **Top bar:** upload icon, user name and caret on the right (see Phase 3),
  and a search box on the left: 641.2 × 36 at 293,23, 1px FYP/Border,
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
- Checkboxes drive it too (Bertrand, 2026-11-17; no Seann frame has two or
  more rows checked): Details shows the file checked last that is still
  checked (Select all: the last file in the list), and closes when no file is
  checked. Below 1024 wide a checkbox does not open it (it would cover the
  list).
- A sidebar item always opens its screen in the default state (Bertrand,
  2026-11-17): 02 FILES goes to the root with no search, filter, selection,
  Details or Back/Forward history, also from FILES / VERSIONS.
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

- Folder details, search results, empty folder states beyond 188:20157,
  grid view.

## Phase 2: actions

Flows follow Wir's prototype connections on the WIP frames: "⋮" opens the
row menu, New opens the New menu, the toolbar Download opens the download
dialog for the selection, and each menu item opens its dialog.

### Menus

- **Row menu**: replaced by Seann's fixed version, see "Phase 3 / Row menu".
  The older 188:12332 drew the trash on a red square (a visual bug).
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
| ~~Upload progress~~ | 179:811 | Not used since 2026-11-17: the progress shows in the upload tray |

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
- **Download** (mocks) does not transfer anything; the button closes the
  dialog. With the API it downloads (docs/api.md).
- **File already exists → Cancel** returns to the file list of the Upload
  dialog, so the file can be removed there.

### Upload flow (Bertrand, 2026-11-17)

- Upload files dialog: pick files, press Upload; the "Not enough space" and
  "File already exists" steps come first when needed. Then the dialog closes
  right away and the upload tray shows the progress. There is no progress
  dialog any more (179:811 is not used).
- The tray is part of the shell, so it shows on every screen (Dashboard too)
  while uploads run or just finished, and uploads keep running when the user
  switches screens.
- Files chosen while others are still uploading join the same queue and the
  same tray list. Once every file is finished, the next upload starts a new
  list.

### Upload tray (287:775, 291:5604, 291:5974)

- Shown as soon as an upload starts, on every screen. 400 wide, docked
  bottom-right right above the footer, 1px FYP/Border on top and left only,
  padding 20, gap 10.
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
- API only, no frame yet: a file the backend refused shows its message in red
  in its row ("Not enough space", a name conflict, …), and a file saved
  without a verified backup copy shows "Saved · backup not verified". When
  such rows exist, the done state reads "N FILES UPLOADED · M FAILED" and
  keeps those rows under the header instead of the "Backup verification…"
  line. "Not enough space" from the backend also opens that pop-up.
- Uploaded files appear in the list as Pending verification (yellow), never
  Protected.

### Simulation (mock only)

- Uploads run one file at a time, about 2.5 s each, in `src/mocks/files.ts`;
  they keep running while the Files screen is open.
- Not enough space compares the chosen files with 250 − 205 GB free, so it
  only shows for more than 45 GB of files.
- The storage bar does not change after uploads or deletes.
- New items are sorted like the rest of the list (see "Sort").

## Phase 3: Versions, Sort, row menu, hover (2026-10-29)

Source: Seann's **"Main Page"**, section "Website". Main Page is read only
for us: read values and export, never edit.

| Frame | Node | What it shows |
|---|---|---|
| FILES / VERSIONS | 328:3 | Version list with the CURRENT badge |
| Same, "⋮" open | 331:249, 330:51, 331:444 | Row menu, View / Restore / Download hovered |
| Preview | 331:645 | Full-screen preview after View |
| Files, Sort open | 280:3079 (278:2673 before) | SORT button and menu |
| Files, row menu fixed | 275:1885 (275:673 … 275:1585 per item hovered) | Seann's fix of the Delete item (2026-10-16) |
| SVG | 335:1344 | Seann's icon library (34 icons) |

**Since 2026-10-29 the Files screen follows Seann's frames** (Bertrand:
"samain kaya punya Seann"). Where they differ from the WIP sections above,
these values win:

- **Main:** padding 22 / 35 (the Dashboard keeps 25). Details panel 293 wide,
  padding 15 / 23.5.
- **Top bar:** search box as before (search icon now the library's 17 × 17,
  gap 15); on the right the **upload icon** 15 × 19 (334:1281), gap 25, then
  the user name and caret. It is on every screen: on Files it opens the Upload
  dialog, on the Dashboard it opens Files with the Upload dialog.
- **Title** (101 high, padding bottom 16): nav row 23 high; Back / Forward /
  Refresh 33 apart (24 visually, 9 between); breadcrumb 9 after Refresh.
- **Storage:** "0.67 TB / 2.00 TB", 33% (mock 666 of 2000 GB). With
  `?storage=full`: 1.84 TB, 92%, red. "Not enough space" now only shows for
  more than 1.33 TB of files.
- **Toolbar** (261:1853, 253:25817): New; **Download** (only while something
  is selected); **Move** (move-to-folder icon 19 × 15, 334:1300); **Delete**
  (filled trash 15 × 16.88, 334:1301). Download / Move / Delete: padding
  4 / 6, radius 2, gap 10, FYP/Selected on hover; the boxes are 50 apart.
  Move and Delete act on one selected item and are not dimmed when nothing
  is selected (as drawn); they just do nothing then.
- **No summary row under the toolbar.** The summary and legend sit at the
  bottom of Main (278:2891): 44 high, padding 13 / 0, gap 20. The "N items"
  and "N selected" count is gone. The Dashboard's Unprotected chip and counts
  use the same bottom row (no Seann frame for that state).
- **List header** (278:2750): the full 816 width, 51 high, padding
  15 / 7 / 15 / 12, gap 48; columns checkbox 17, NAME (230), TYPE 50, SIZE
  65, MODIFIED 140, SORT 55. The SORT box is FYP/Selected at 76%, full while
  its menu is open.
- **Rows** (278:2772): 800 wide (3 from the 13-wide scrollbar, whose space is
  always kept), 37 high, padding 8 / 11.5, gap 48; columns 17, NAME (230),
  50, 65, 140, "⋮" 35. A **selected row has no fill**, only the checked box.
- Seann's sidebar still shows 03 VERSIONS in the Files frames; Versions is
  merged into Files (328:3 has two items).

### Sidebar

Only 01 HOME and 02 FILES (Versions merged into Files, Seann, 2026-10-29).

### FILES / VERSIONS

Opened from "View Versions" in a file's row menu (folders: disabled). It
reuses the Files title (same back / forward / refresh, breadcrumb, storage
bar), with the heading "FILES / VERSIONS". **Back** returns to the file list,
Forward is disabled there, and the breadcrumb's last folder is a link back to
the list. There is no toolbar, summary row, or item count. The Details panel
of the file stays on the right.

- **File card** (110 high, padding 30 / 0, line at the bottom): two groups
  223 apart, centered (7.5 in from each side at 816 wide).
  - Left, gap 20: file icon 33 × 41.8 in FYP/Symbol_1 (the row icon at
    2.2×, by type); name in Space Grotesk 24 / wght 600, FYP/Primary
    (FYP/Header without upper case); "<TYPE> File" • "<size>" in Secondary,
    FYP/Primary (Figma's "•" is a 21-wide list bullet).
  - Right: 1px FYP/Border line on the left, padding left 20, gap 74:
    "Total Versions" / count and "Current Version" / "04". Labels Secondary,
    FYP/Secondary; values FYP/Header, FYP/Primary and FYP/Symbol_1.
- **Header** (65 high, padding 22 / 16 / 22 / 40, line at the bottom): VER,
  DATE & TIME, TYPE, SIZE, ACTIONS in Secondary, FYP/Primary.
- **Rows** (81 high, padding 30 / 20 / 30 / 40, gap 93, line at the bottom):
  columns VER 50, DATE & TIME 150, TYPE 60, SIZE 65, actions 35. Text
  Secondary; VER FYP/Primary (wght 700 on the current row), the rest
  FYP/Secondary. Newest version at the top.
  - Current row: a 7 × 7 FYP/Symbol_1 dot 18 from the left, and the
    **CURRENT** badge: 16 high, padding 1 / 10, radius 5, FYP/Symbol_1 fill,
    "CURRENT" in **raw** Space Grotesk 11 / wght 400, **raw** #FFFFFF (token
    `badge-ink`), 31 left of "⋮".
  - "⋮" (3 × 14) gets a 22 × 22 FYP/Selected circle while its menu is open.
- **Row menu** (331:376): 196 wide, padding 12 / 16, FYP/Background, 1px
  FYP/Border, drop shadow 4 / 4 blur 4 black 25% (token `shadow-menu`), top
  29 below the row top, right edge 12.5 left of the "⋮" circle. Items 32
  high, padding 0 / 5, gap 10, FYP/Selected on hover: View (eye 17.69 ×
  11.84), Restore (13.09 × 16.58), Download (15 × 15). Icons keep their own
  widths, so the labels do not line up (as drawn). Restore is disabled on the
  current version.
- **Preview** (331:645): FYP/Primary at 85% over the whole page. At 23,23:
  close "×" 16 × 16, gap 41, then the file icon and title as in the file card,
  in FYP/Background. The image is centered.
- **Download** opens the Download dialog with the version's size.

Decisions (Bertrand, 2026-10-29):

- **Mock data:** dataset_2026.csv has four versions; the newest (04) is
  current. The frame shows rows 01–03 with CURRENT on 01 while the card says
  4 / 04. The other files have one or four versions; Details VERSION is the
  current version's number.
- **Restore:** a confirmation pop-up (no frame yet; 480 wide, the usual
  dialog style): "Restore version 02 of “name”?", then "It is saved as version
  05, the current version. The other versions are kept. The file is
  Unprotected until the backup copy of version 05 is verified." Cancel /
  Restore. Restore copies the version as a new current version; the file
  becomes Pending verification (yellow), never Protected.
- **Preview:** there is no file content without the API. Images uploaded in
  this session keep a local URL and are shown; every other file shows its
  icon (66 × 83.6, FYP/Symbol_1) and "Preview is not available for this
  file." in Body, FYP/Background ("try it first").
- **Replace** on upload adds a version to the existing file.

### Sort (280:3079)

- **SORT button:** at the right end of the table header, its right edge 1
  from the table's: 68 × 23, FYP/Selected, radius 3, padding 7; sort icon
  14 × 9, gap 5, "SORT" in Secondary, FYP/Primary.
- **Menu:** 196 wide, padding 12 / 16, shadow as above, 3 under the button and
  6 in from its right edge. Rows 32 high: a 20 × 20 box with the check (16.3 ×
  12.03) when chosen, gap 10, label in Secondary, FYP/Primary. Group labels
  in **raw** Space Grotesk 10 / wght 400 (13 high); the 2nd and 3rd have a
  1px FYP/Border line on top.
  - "Sort by": Name, Type, Size, Modified (one at a time).
  - "Sort by" (Figma uses the same label twice): New to old, Old to new.
  - "Protection": Protected (green), Pending (yellow), Unprotected (red),
    each with its 8 × 8 dot. Several can be checked; none checked = all files.
    With a filter on, folders are hidden (as in 280:3079). "Unprotected" here
    means no backup copy (red); Pending files are also Unprotected elsewhere.
- **Default:** Name, New to old. Folders always come first.
- **"New to old"** is each key's natural order: Name and Type A to Z, Size
  largest first, Modified newest first. "Old to new" reverses it.
- **NAME / MODIFIED headers** set the same state: a new column starts at New
  to old, clicking it again flips the order. The caret points up for Old to
  new on the sorted column.
- The menu stays open while choosing; Escape or a click outside closes it.

### Row menu (Seann's fix, 275:1885, 2026-10-16)

- 196 × 186, padding 12 / 16, FYP/Background, 1px FYP/Border, shadow as
  above. Top level with the "⋮" circle (6.5 below the row top), right edge
  11.7 left of it (51.7 from the table's right edge).
- Items 32 high, padding 0 / 5, gap 10, FYP/Selected on hover: Download,
  View Versions (14.93 × 15), Rename, Move, then Delete with a 1px
  FYP/Border line on top: red trash 11.25 × 12.5 (stroke 1.25, no square)
  and "Delete" in FYP/Symbol_1.
- "⋮" gets the 22 × 22 FYP/Selected circle while the menu is open and on
  hover.

### Clicking and hover (Wir, 2026-10-16)

- **The NAME column** (icon, name, and the empty space up to TYPE, the full
  row height) opens a folder or shows a file's Details; while it is hovered
  the whole row turns FYP/Selected and the name is underlined (Bertrand,
  2026-10-30). TYPE, SIZE and MODIFIED are not clickable (Wir: not the whole
  row, 2026-10-16). The checkbox and "⋮" keep their larger click areas.
- **Hover on everything clickable.** Figma only draws the menu item fill,
  the "⋮" circle, and the toolbar button fill; the rest is ours (Bertrand
  approved our version, 2026-10-29)
  (`src/index.css`):
  - `hover-link` (underline): breadcrumb, file and folder names, NAME /
    MODIFIED, toolbar Download, user name, Move dialog path.
  - `hover-fill` (FYP/Selected): menu items, sidebar items (fill without the
    bar), back / forward / refresh, checkboxes (box fill), secondary and
    danger dialog buttons, Move dialog folders, tray caret, version "⋮".
  - `hover-dim` (80% opacity): New, Sign in, primary dialog buttons, the
    Dashboard links (already underlined), every "×".
  - SORT goes to FYP/Border, the Login eye to FYP/Primary, the drop zone to
    its drag-over look.
  - Enabled buttons and links show the pointer cursor.

### Phones and tablets (Bertrand, 2026-10-29)

No Figma frames yet; Bertrand approved our layout ("langsung coding
usulanku"). Breakpoints `md` 768 and `lg` 1024. From 1024 up everything is
as above, zoomed by min(height / 1024, width / 1440).

- **Below 1024:** no zoom and the page scrolls. The sidebar is hidden; a
  burger (18 × 12, three 1.5 bars; **not from Figma**, Seann's library has
  none) left of the logo opens the same sidebar as a 260-wide drawer from the
  left over FYP/Primary at 60%, with the library "×" at 16,16. "×", Escape, a
  tap outside, or choosing a screen closes it (Bertrand, 2026-10-29; this
  replaced a bottom nav). The top bar is one row: burger, logo (115 × 28),
  upload icon and user; it sticks to the top of the window while the page
  scrolls (Bertrand, 2026-10-29). On Files the search box is a full-width row
  under it that scrolls away with the page. Main has
  16 padding. The footer stacks its two groups. The Details panel covers the
  screen ("×" closes it), and View Versions does not open it there. The
  upload tray is full width at the bottom. Dialogs keep 16 from the
  screen edges and shrink; their footer wraps.
- **Files, 768–1023:** all columns, 24 apart instead of 48.
- **Files, below 768:** columns checkbox, name, "⋮"; the size (or "Folder")
  and date are under the name. Storage goes under the title, full width. The
  toolbar's Download / Move / Delete show only their icons below 640.
- **Versions, below 1024:** the file card stacks; the table shows VER, DATE &
  TIME and actions only.
- **Dashboard, below 768:** the two-column blocks stack, and the Unprotected
  files table shows NAME and SIZE only.

### Dashboard data (Bertrand, 2026-10-29)

The Dashboard counts its unprotected files and protected bytes from the
Files mock, so both screens agree: State B shows 85.8 GB (dataset_2026.csv,
raw_photos.zip, thesis_draft.pdf pending), 89.53%. With `?state=a` every file
in the Files mock is Protected and verified.

### Icons (335:1344)

Exported into `src/components/icons.tsx`: `sort`, `check` (the Sort menu's
16.3 wide one; the library's is 16.22), `restore`, `eye`, `eyeOff`, `close`
(from the preview, 332:1259). The Login open eye now uses `eye` centered in
the same 18 × 16 box (it was the Material Symbols "visibility").

Replaced with the library versions (Bertrand, 2026-10-29): `caret` (now
9 × 4, was 8.81 × 4.40), `search` (17 × 17, was 18), `home` and `files`
(folder), which were the same shapes at slightly different sizes. Added for
Seann's toolbar and top bar: `moveFolder` (334:1300), `trashFill`
(334:1301), `upload` (334:1281). The rest already matched: file, image,
text, PDF, archive, plus, kebab, download, versions (scaled), rename, move,
logout, back / forward / refresh, and the red trash (334:1329).