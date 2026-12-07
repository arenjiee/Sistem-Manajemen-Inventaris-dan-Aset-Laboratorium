# Sistem Manajemen Inventaris dan Aset Laboratorium

Aplikasi web untuk mengelola aset laboratorium: pencatatan aset, peminjaman, kerusakan, pemeliharaan, QR code, dan laporan penyusutan.

Dibangun dengan **Next.js 15 (App Router)**, **PostgreSQL**, **NextAuth (Credentials)**, dan **Tailwind CSS**.

## Fitur

- **Autentikasi & role**: `admin`, `kepala_lab`, `laboran`, `peminjam`.
- **Aset**: tambah, edit, hapus, riwayat perpindahan lokasi, QR code, nilai & penyusutan garis lurus.
- **Peminjaman**: pengajuan, persetujuan/penolakan, penyerahan aset, pengembalian, pembatalan, deteksi keterlambatan.
- **Kerusakan**: laporan kerusakan (otomatis menurunkan kondisi aset), penyelesaian + biaya perbaikan.
- **Pemeliharaan**: jadwal preventive/corrective, penugasan petugas, update status & biaya.
- **Master data**: kategori, lokasi, dan user (termasuk nonaktifkan user).
- **Scan QR**: QR aset berisi URL langsung ke halaman scan; bisa dibuka dari kamera HP. Halaman scan juga mendukung scan kamera in-browser (Chrome/Edge) dengan fallback input token manual, serta tombol cepat "Ajukan Pinjam" dan "Laporkan Kerusakan".
- **Dashboard**: ringkasan aset, peminjaman aktif, kerusakan, jadwal pemeliharaan, keterlambatan, serta grafik kondisi aset, peminjaman per status, dan aset per kategori.
- **Audit Log**: riwayat aktivitas create/update/delete dan setuju/tolak/kembalikan dll. (admin only).
- **Pencarian & pagination** pada tabel aset, peminjaman, kerusakan, dan pemeliharaan.
- **Export Laporan CSV** (kondisi aset dan penyusutan).

## Prasyarat

- Node.js 20+
- PostgreSQL 14+

## Setup

1. Install dependency:

   ```bash
   npm install
   ```

2. Salin environment:

   ```bash
   copy .env.example .env
   ```

   Buka `.env`, sesuaikan `DATABASE_URL` (host, port, database, user, password) dan buat `NEXTAUTH_SECRET` yang acak dan panjang.

3. Pastikan database (misalnya `lab_aset`) sudah dibuat di PostgreSQL, lalu jalankan:

   ```bash
   npm run db:init
   npm run db:seed   # opsional: data contoh
   ```

   Kedua perintah aman dijalankan berulang kali (idempotent).

4. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

   Buka http://localhost:3000

## Akun contoh (setelah `db:seed`)

| Email | Password | Role |
| --- | --- | --- |
| admin@lab.ac.id | password123 | admin |
| budi@lab.ac.id | password123 | kepala_lab |
| andi@lab.ac.id | password123 | laboran |
| siti@lab.ac.id | password123 | peminjam |

## Perintah

| Perintah | Keterangan |
| --- | --- |
| `npm run dev` | Jalankan mode development |
| `npm run build` | Build produksi |
| `npm start` | Jalankan hasil build |
| `npm run db:init` | Buat/update skema database |
| `npm run db:seed` | Isi data contoh |

## Struktur singkat

```
app/            Halaman & server actions per modul
components/     Komponen UI
lib/            Auth, database, validasi (zod), helper format
db/             schema.sql & seed.sql
scripts/        init-db.js & seed.js
```
