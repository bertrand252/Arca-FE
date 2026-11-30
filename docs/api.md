# Arca API (frontend view)

Source: the backend repo `arca-be`, branch `develop` (read on 2026-11-30, last
backend commit 0fcec1a). The backend docs are the source of truth:

- `docs/files-api.md`: Files, folders, versions, fields and errors
- `docs/dashboard-quota-api.md`: dashboard, system metrics and quota
- `docs/postman/README.md` and `Arca docs.json`: every request with examples
- `README.md`: login, logout, `/api/me/`, quota, dashboard

This file lists what the frontend uses and where the API and the Figma design
do not match yet. Update it when the backend changes.

## Connection

- Local backend: `http://127.0.0.1:8000`. It needs Python 3.14, MySQL 8.4 and
  `xdelta3` (see the backend's `docs/development.md`), and demo data from
  `seed_demo --username asep`.
- Auth is the Django session cookie. Every unsafe request (`POST`, `PUT`,
  `PATCH`, `DELETE`), including login, sends the CSRF token in `X-CSRFToken`.
  Login rotates the token, so read the `csrftoken` cookie again after login.
- CORS is not configured. In development, the Vite proxy forwards `/api/` to
  `ARCA_API_URL` (`server.proxy` in `vite.config.ts`). The proxy
  must keep the browser's `Host` header (`changeOrigin: false`). Vite's string
  shorthand rewrites it, and Django then rejects every unsafe request with
  `403` "Origin checking failed - http://localhost:5173 does not match any
  trusted origins" (HTML body).
- The first token comes from `GET /api/csrf/` (`200 {"message": "CSRF cookie
  ready."}`, sets `csrftoken`, no session), in one place: `csrfToken()` in
  `src/api.ts`, called only when the cookie is missing.
- Keep the backend URL and any credentials out of Git (`.env.local`, see
  `.env.example`). `VITE_USE_MOCKS=true` runs the UI on `src/mocks/` without
  a backend (needed for the Vercel preview, which has no backend).
- Login answers `200 {"message": "Login successful"}` with no user data, so
  the frontend calls `/api/me/` right after. Wrong credentials: `401
  {"detail": "Invalid username or password"}`. Empty fields: `400 {"detail"}`.
- Without a session, `/api/me/` and `/api/logout/` answer `403 {"detail":
  "Authentication credentials were not provided."}`.

## Endpoints

All paths end with a slash. IDs are positive integers; root is "no
`folder_id`" when browsing and JSON `null` when moving.

| Screen | Method | Path | Notes |
|---|---|---|---|
| Login | GET | `/api/csrf/` | Sets the first `csrftoken` cookie |
| Login | POST | `/api/login/` | `{username, password}` |
| Shell | POST | `/api/logout/` | |
| Shell | GET | `/api/me/` | `{id, username, email}`. No role. |
| Files | GET | `/api/folders/?folder_id=` | `{breadcrumbs, folders, files}`, one level only. Omit `folder_id` for root. |
| Files | POST | `/api/folders/` | `{name, parent_id}` |
| Files | PATCH | `/api/folders/{id}/` | Exactly `{name}` (rename) or `{parent_id}` (move; `null` = Home) |
| Files | DELETE | `/api/folders/{id}/` | `204`, the folder and everything inside |
| Files | POST | `/api/folders/{id}/restore/` | Whole folder back at its old place and name |
| Files | GET | `/api/files/?search=&ordering=&protection=` | Search covers all folders by filename. |
| Files | GET | `/api/files/{id}/` | Details panel data |
| Files | POST | `/api/files/` | Multipart `file`, `folder_id`, optional `conflict_action=keep_both`. One file per request. |
| Files | PUT | `/api/files/{id}/content/` | Replace content (makes a new version) |
| Files | PATCH | `/api/files/{id}/` | Exactly `{name}` (rename) or `{folder_id}` (move) |
| Files | DELETE | `/api/files/{id}/` | `204`, no body |
| Files | POST | `/api/files/{id}/restore/` | Deleted-file restore, once per file |
| Files | GET | `/api/files/{id}/download/` | Attachment |
| Files | POST | `/api/files/download/` | `{file_ids: [...], folder_ids: [...]}`, one ZIP; folders with everything inside |
| Versions | GET | `/api/files/{id}/versions/` | `{file, version_count, versions}`, newest first |
| Versions | GET | `/api/files/{id}/versions/{version_id}/download/` | `version_id` is the row `id`, not the number |
| Files | GET | `/api/me/quota/` | `{limit_bytes, used_bytes, remaining_bytes}`; `400 quota_not_configured` |
| Files | GET | `/api/files/?protection=unprotected&all_folders=true` | Unprotected files from every folder (no `folder_id`) |
| Dashboard | GET | `/api/dashboard/` | Whole-NAS protection, compression, disks, the user's 3 largest unprotected files |
| Dashboard | GET | `/api/dashboard/system/` | CPU, RAM, server uptime |

## Fields the UI uses

- Breadcrumbs: `[{id, name}]`, root is exactly `[{"id": null, "name": "Home"}]`.
- Folder: `id, name, parent_id, path` only. There is no date, so the
  MODIFIED column shows "—" for folders. `GET /api/folders/{id}/` also exists
  (metadata and breadcrumbs, no contents); the frontend does not need it.
- `/api/folders/` lists folders and files by name A to Z and has no filter or
  ordering. The frontend calls `/api/files/?folder_id=&ordering=&protection=`
  for the files when the order is not Name A to Z or the Unprotected filter is
  on. A nonblank `search` ignores `folder_id` and also takes `ordering` and
  `protection`. The Unprotected filter (opened from the Dashboard) uses
  `protection=unprotected&all_folders=true` without `folder_id`; those rows,
  and search results, show the file's folder under its name.
- Quota: `{limit_bytes, used_bytes, remaining_bytes}`; without a quota `400
  {"code": "quota_not_configured", "detail": "..."}` (the bar shows "No quota
  set"). The local seed gives 2 GiB per user.
- File (list): `id, name, folder_id, path, size_bytes, created_at, updated_at,
  protection`. Details add `sha256`, `uploader {id, username}`,
  `current_version {id, version_number, created_at}`.
- `protection`: `is_protected, verification_status, verified_at,
  compression_algorithm (zstd | null), stored_size_bytes, saved_bytes,
  compression_ratio`. The database stores `pending`, `verified` or `failed`,
  but the API computes the value on every read (`get_file_protection` in the
  backend's `storage/services.py`), so the UI can receive five values:
  `verified`, `pending`, `failed`, `missing` (no backup copy, or the copy is
  for an older version) and `unavailable` (backup storage could not be read).
  A stored `verified` turns into `failed` when the copy on disk no longer
  matches its record.
- Version: `id, version_number, previous_version_id, size_bytes, sha256,
  created_at, is_current`.
- The file type shown in the UI is not a field; take it from the extension.

Protection mapping in the UI (never show Protected unless verified):

| API | UI |
|---|---|
| `is_protected: true` | Protected (green) |
| `verification_status: "pending"` | Pending verification (yellow) |
| anything else | No verified copy / Unprotected (red) |

## Dashboard

- `GET /api/dashboard/`: `storage.primary` and `storage.redundancy` (shown as
  Backup storage) each have `configured, available, path, total_bytes,
  used_bytes, free_bytes, used_percent`. These are the whole disk the folder
  is on, not Arca's own data: locally both test folders are on the same drive,
  so both bars show the same numbers. `path` is a server path and is never
  shown. A disk that is not configured or not available shows "Not
  available".
- Protection and compression are whole-NAS numbers (all users).
  `protection`: `total_bytes, protected_bytes, unprotected_bytes, percentage`,
  file counts and `status`. `compression`: `original_bytes,
  redundancy_bytes` (Physical backup), `space_saved_bytes, ratio, status`.
  `state` is `all_protected`, `needs_attention` or `null`. The greeting status
  and the warning banner come from `state` and `unprotected_bytes` (when the
  unprotected files are all zero bytes, the count is shown instead).
- `unprotected.preview`: the signed-in user's three largest unprotected files
  (`id, name, extension, size_bytes, verification_status`), shown in the
  Unprotected files table; REASON comes from `verification_status` as in
  Files (gap 8).
- A block whose `status` is not `ok` (`unavailable`, `not_measured`) or a
  `null` value shows "—" / "not available yet". `integrity` is still
  `not_measured`, so "Last integrity check: not available yet" stays.
- Real totals can be a few KB, so the Dashboard shows API sizes with the
  B / KB / MB / GB format of Files (12 KB, not "0 MB").
- `GET /api/dashboard/system/`: `cpu_percent, ram_used_bytes,
  ram_total_bytes, ram_percent, uptime_seconds, process_uptime_seconds`. The
  UI uses `uptime_seconds` (since the server booted): "40 min" / "5 hours" /
  "12 days" in the System block and "3D 03H 55M" in the footer on every
  screen. Collection failures answer `503`; the values then show "—".

## Errors

Bodies are `{"error": "..."}`, `{"errors": [...]}` or
`{"errors": {"field": [...]}}`; account routes use `{"detail": "..."}`. CSRF
failures may be HTML. Check the status and content type before parsing.
`204` and downloads have no JSON body. `401` (Files) or `403` (account) means
the session is gone: go back to Login. `503`: refetch before retrying a change.
`507`: not enough space (the "Not enough space" pop-up).

Login: after five failed logins for the same username and client address
within five minutes, `POST /api/login/` answers `429 {"detail": "Too many
failed login attempts. Try again later."}` with `Retry-After` in seconds. The
Login page shows "Too many attempts. Try again in 5 minutes." (minutes rounded
up; seconds below one minute). Wrong credentials stay `401`.

Downloads: `503` means the file is incomplete or unavailable on the server
(missing bytes, an unfinished replacement, or a size that does not match the
record). One file (current or old version) up to 100 MB is fetched first, so
an error (503, 404, lost session) shows in red in the Download dialog. Bigger
files open a plain link with `download`, so the browser streams them to disk;
then an error shows only in the browser's download list (Chrome starts
"download.json" and marks it failed). Several items, or any folder (also a single one),
POST `{file_ids, folder_ids}` to `/api/files/download/` and are saved from a
blob as `arca-files.zip` (the server's `Content-Disposition` name); an empty
selection answers `400 {"error"}`. Folders have no size, so the Download
dialog shows "N items" instead of a total when a folder is included.

Folders: rename and move use `PATCH /api/folders/{id}/`; the backend answers
`400` for a name in use ("A folder with this name already exists here."), a
move into the folder itself or a subfolder ("Parent folder hierarchy must not
contain a loop.", "A folder cannot be its own parent."), or a name with a path ("Enter a folder name, not a path"), and
`404` "Folder not found in your storage.". The Move dialog never offers the
folder itself, so its subfolders cannot be reached. `DELETE` hides the folder
and everything inside; the pop-up then offers Restore (`POST
/api/folders/{id}/restore/`), which uses up the one restore of every file
inside, as the pop-up says. A folder can always be deleted again (backend
e76a077). Restoring it again is refused when any file inside has already used
its one restore: `400 {"errors": ["This folder cannot be restored because it
contains a file that has already been recovered once."]}`, shown in red in the
pop-up, and the folder stays deleted. The limit is per file, so a folder with
no files can be restored again.

Name conflicts are **not** `409`. Upload, rename, move and new folder answer
`400 {"errors": ["A file or folder already uses this name."]}` (rename: "A
file with this name already exists here."). The Upload dialog therefore reads
the folder (`GET /api/folders/`) and the quota before sending, and asks Keep
both (`conflict_action=keep_both`) or Replace (`PUT /api/files/{id}/content/`)
itself. A folder with the same name can only be kept both.

Quota: an upload over the quota answers `400 {"code": "quota_exceeded",
"detail"}`; the frontend treats it like `507` ("Not enough space" pop-up). The
dialog also checks `/api/me/quota/` first, so most cases never reach the
backend.

`DELETE` answers `204` with `Content-Type: text/html` and an empty body.
A second restore of the same file answers `400 {"errors": ["This file has
already been recovered once."]}`. Restore works whether or not the file had a
backup copy (it uses the deleted-file storage), but the Delete pop-up says a
file without a backup copy cannot be restored, so the frontend offers Restore
only for files with one. Confirm with the team which is right.

Upload `201` or replacement `200` with a non-null `warning` means the file was
saved but its backup could not be verified. Show the warning, refresh, and do
not upload again automatically. The warning text says "redundant copy", which
the UI never shows, so the upload row says "Saved · backup not verified".

## Gaps between the API and the design

Ask the backend team (Wir) before building around these:

Solved in backend 754c539 (2026-11-22): CSRF bootstrap, folder rename / move
/ delete / restore, folder download. Solved in 0fcec1a (2026-11-30): dashboard
protection, compression and unprotected numbers, server uptime, unprotected
files across all folders.

1. Upload progress: the API has no progress endpoint and answers only after
   the backup attempt. Byte progress can come from `XMLHttpRequest`
   `upload.onprogress` (fetch has no upload progress); the wait after 100% is
   the backup step (about 49 s for a 200 MB file locally). Cancel Upload has
   no agreed backend behaviour yet.
2. `protection` filter accepts only `all` or `unprotected`, and `ordering` only
   `name` / `modified_at`. The Sort menu's Type, Size, Protected and Pending
   options must run in the frontend on the loaded folder.
3. Versions: no rollback endpoint, so "Restore" in the version menu has no API.
   "View" can show an image by downloading the version as a blob.
4. No trash listing: a deleted file or folder can be restored only while the
   frontend still knows its ID (right after Delete).
5. The Files storage bar has no direct field; it uses `/api/me/quota/`.
6. Dashboard: the last integrity check is not measured yet, and the disk bars
   show the whole disk, not Arca's own usage per disk.
7. `/api/me/` has no role, so the account menu cannot show "Administrator".
   With the API the role line is hidden.
8. The Details panel's REASON has no field. The frontend derives it from
   `verification_status` (pending: "Verification pending", failed: "Backup
   copy does not match", missing: "No backup copy of this version",
   unavailable: "Backup storage cannot be read"). "Backup storage full" cannot
   be shown until the API reports it.
