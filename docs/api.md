# Arca API (frontend view)

Source: the backend repo `arca-be`, branch `develop` (read on 2026-11-25, last
backend commit e76a077). The backend docs are the source of truth:

- `docs/files-api.md`: Files, folders, versions, fields and errors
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
| Dashboard | GET | `/api/dashboard/` | Disk totals; protection and compression are `null` (`not_implemented`) |
| Dashboard | GET | `/api/dashboard/system/` | CPU, RAM, process uptime |

## Fields the UI uses

- Breadcrumbs: `[{id, name}]`, root is exactly `[{"id": null, "name": "Home"}]`.
- Folder: `id, name, parent_id, path` only. There is no date, so the
  MODIFIED column shows "—" for folders. `GET /api/folders/{id}/` also exists
  (metadata and breadcrumbs, no contents); the frontend does not need it.
- `/api/folders/` lists folders and files by name A to Z and has no filter or
  ordering. The frontend calls `/api/files/?folder_id=&ordering=&protection=`
  for the files when the order is not Name A to Z or the Unprotected filter is
  on. A nonblank `search` ignores `folder_id` and also takes `ordering` and
  `protection`.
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
- `protection` (`percentage, protected_bytes, unprotected_bytes`) and
  `compression` (`original_bytes, redundancy_bytes, space_saved_bytes,
  ratio`) are all `null` with `status: "not_implemented"`. The page shows "—"
  and "not available yet", hides the Unprotected banner, and says
  "Protection status is not available yet." after the greeting. It already
  uses the numbers once the backend fills them in.
- The Unprotected files table needs a list of every unprotected file (gap
  8), so with the API it says "The list of unprotected files is not
  available yet." and keeps "View all in Files →". "Last integrity check" has
  no field either.
- `GET /api/dashboard/system/`: `cpu_percent, ram_used_bytes,
  ram_total_bytes, ram_percent, process_uptime_seconds`. Uptime is how long the
  backend process has run, not the machine; the System block shows it as
  "40 min" / "5 hours" / "12 days" and the footer (every screen) as
  "0D 00H 40M".

## Errors

Bodies are `{"error": "..."}`, `{"errors": [...]}` or
`{"errors": {"field": [...]}}`; account routes use `{"detail": "..."}`. CSRF
failures may be HTML. Check the status and content type before parsing.
`204` and downloads have no JSON body. `401` (Files) or `403` (account) means
the session is gone: go back to Login. `503`: refetch before retrying a change.
`507`: not enough space (the "Not enough space" pop-up).

Downloads: one file (current or old version) opens a plain link with
`download`, so the browser streams it to disk; its errors show only in the
browser's download list. Several items, or any folder (also a single one),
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
/ delete / restore, folder download.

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
6. Dashboard protection %, unprotected size and compression are not
   implemented (`null`). Do not show made-up numbers as real data. Also
   missing: last integrity check, machine uptime, and Arca's own usage per
   disk (the bars show the whole disk).
7. `/api/me/` has no role, so the account menu cannot show "Administrator".
   With the API the role line is hidden.
8. Unprotected across all folders: `protection=unprotected` without a search
   lists only one folder (root when `folder_id` is omitted). The Dashboard's
   "View unprotected data" link therefore shows only the root's unprotected
   files. Ask for a way to list every unprotected file (for example
   `protection=unprotected` with an `all_folders` flag).
9. The Details panel's REASON has no field. The frontend derives it from
   `verification_status` (pending: "Verification pending", failed: "Backup
   copy does not match", missing: "No backup copy of this version",
   unavailable: "Backup storage cannot be read"). "Backup storage full" cannot
   be shown until the API reports it.
