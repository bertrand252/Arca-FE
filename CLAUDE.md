@docs/backend-AGENTS.md

# Arca Frontend (arca-fe)

Repo ini berisi frontend Arca dan menjadi workspace desain Figma-nya.
docs/backend-AGENTS.md adalah salinan dokumen tim backend. Pakai HANYA sebagai
konteks produk: fitur, istilah, data, dan aturan yang harus tercermin di UI.
Bagian tentang server, SSH, Linux permission, disk, dan repo arca-be TIDAK berlaku
di sini.

## Batas kerja

- Repo ini khusus frontend. Jangan menyentuh server Arca, SSH, Tailscale,
  atau repo arca-be.
- Jangan membuat atau mengubah kode backend.
- Jangan menyimpan secret, token, atau kredensial di repo.

## Git

- Dua branch utama: develop (kerja harian) dan main (versi stabil).
- Jangan commit langsung ke main. Main hanya di-update lewat Pull Request
  dari develop, setelah satu screen atau fitur selesai dan berjalan.
- Semua pekerjaan di-commit ke develop. Sebelum mengubah kode, cek bahwa
  branch aktif adalah develop dan cek git status.
- Commit kecil dengan pesan jelas, format: feat(nama-screen): deskripsi.
- Untuk eksperimen besar yang belum pasti dipakai, sarankan branch sementara
  dari develop.
- Jangan pernah menjalankan git reset --hard, git clean -fd, atau git push --force
  tanpa persetujuan eksplisit.

## Stack

Belum diputuskan. Jangan scaffold framework apa pun sebelum stack ditetapkan
di bagian ini.

## API

Kontrak API dari tim backend belum ada. Kalau nanti tersedia, simpan di docs/api.md.
Sampai saat itu, pakai data dummy dan simpan di satu tempat (misalnya src/mocks/),
supaya mudah diganti dengan API asli.

## Desain Figma~

- File: "Arca NAS" — [PASTE LINK FIGMA DI SINI]
- Desainer utama: [NAMA TEMAN]. Screen tambahan dibuat di page WIP masing-masing,
  misalnya "Bertrand – WIP".
- Koneksi ke Figma lewat Figma Console MCP (southleft/figma-console-mcp), karena
  plan Figma gratis hanya dapat 6 tool call per bulan di Figma MCP resmi.
  Plugin bridge harus berjalan di Figma desktop pada file yang sedang terbuka.
- Isi file saat ini: References, Font Guideline, Login Page, Website (frame utama),
  dan Website (Cancelled). Abaikan "Website (Cancelled)".
- Banyak elemen masih berupa Group, belum jadi komponen.

### Aturan desain (wajib)

1. Hanya buat/ubah elemen di page WIP milik user yang sedang bekerja.
   Jangan sentuh page lain.
2. Ikuti gaya frame "Website": layout, spacing, tipografi, warna.
3. Setiap blok konten pakai komponen Card. Kalau belum ada, tanyakan dulu.
   Jangan membuatnya sendiri.
4. Pakai text styles dan color styles "FYP". Jangan bikin style baru.
   Warna yang terlihat: #FFBC00, #C53D2F, #A9A9A4, #666666, #111111, #E5E1D8.
   Verifikasi dari styles FYP, jangan asumsikan.
5. Pakai auto layout.
6. Sebelum menggambar, jelaskan rencana layout dan tunggu persetujuan.
7. Kerjakan satu screen sampai selesai sebelum pindah.

Saat mengimplementasikan ke kode, ambil warna dan font dari styles FYP dan jadikan
design token di satu tempat. Jangan hard-code hex di banyak file.

## Screen yang dibutuhkan

1. Login (akun aplikasi, bukan akun Linux)
2. Dashboard: protection %, compression ratio, storage savings, kapasitas
   primary vs redundant storage
3. File browser: upload, download, rename, delete, folder
4. Detail file: protected/unprotected, status kompresi, rasio kompresi,
   status verifikasi checksum
5. Daftar unprotected data (wajib, lihat backend-AGENTS.md bagian 16)
6. Recovery: restore per file dari redundant storage
7. Admin: kelola user dan quota

Cek frame "Website" sebelum mengusulkan screen baru, supaya tidak dobel.
Ide screen yang belum digambar ada di docs/design-ideas.md.

## Aturan label UI

- Pakai: Protected, Unprotected, Redundant copy, Storage savings, Compression ratio.
- Jangan pernah tulis "RAID" atau "Mirror" di UI.
- Protection % dihitung dari ukuran file asli, bukan ukuran hasil kompresi.
  Tampilkan keduanya terpisah.
- Jangan tampilkan file sebagai Protected kalau belum terverifikasi.

## Pertanyaan terbuka

Apakah menghapus file juga menghapus redundant copy-nya? Ini menentukan apakah
screen Recovery menampilkan "file terhapus" atau "file rusak/hilang di primary".
Jangan asumsikan. Tanyakan dulu sebelum mendesain atau membuat screen Recovery.
