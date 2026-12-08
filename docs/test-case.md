# Dokumen Test Case
## Sistem Manajemen Inventaris dan Aset Laboratorium

| Item | Keterangan |
|------|------------|
| Nama Proyek | Rancang Bangun Sistem Manajemen Inventaris dan Pemeliharaan Aset Laboratorium Berbasis Web |
| Mata Kuliah | Project Based Software Engineering — Sisfo Unhas 2026 |
| Kelompok | Kelompok 3 |
| Versi Dokumen | 1.0 |
| Jenis Pengujian | Integration / Smoke Test (otomatis) + skenario manual (UI) |
| Tools | Node.js Test Runner (`node:test`), PostgreSQL, Next.js 15 |

---

## 1. Tujuan

Dokumen ini mendefinisikan seluruh test case yang dipakai untuk memverifikasi bahwa
aplikasi memenuhi 8 fitur utama:

1. Registrasi aset
2. Klasifikasi dan pengelompokan barang
3. Pencatatan lokasi aset
4. Peminjaman dan pengembalian
5. QR Code untuk identifikasi aset
6. Pencatatan kerusakan
7. Jadwal pemeliharaan
8. Laporan kondisi dan penyusutan aset

Test case otomatis diimplementasikan pada `scripts/smoke-test.js` dan dijalankan dengan
`npm test`. Setiap test yang menyentuh data berjalan di dalam transaksi database yang
kemudian di-`ROLLBACK`, sehingga data demo tidak berubah.

---

## 2. Lingkungan Pengujian

| Komponen | Nilai |
|----------|-------|
| Runtime | Node.js 24 |
| Framework aplikasi | Next.js 15.5.29 |
| Database | PostgreSQL |
| Library test | `node:test` + `node:assert/strict` |
| Perintah | `npm test` |
| Prasyarat | Database sudah diinisialisasi (`npm run db:init`) dan di-seed (`npm run db:seed`) |

---

## 3. Matriks Test Case Otomatis

| ID | Modul | Judul Test Case | Jenis | File |
|----|-------|-----------------|-------|------|
| TC-01 | Database / Skema | Kolom `users.location_id` tersedia | Otomatis | `scripts/smoke-test.js` |
| TC-02 | Peminjaman | `rejectLoan` menolak pengajuan dengan parameter benar | Otomatis | `scripts/smoke-test.js` |
| TC-03 | Audit Log | Insert audit log memakai kolom `lib/audit.js` | Otomatis | `scripts/smoke-test.js` |
| TC-04 | Aset | Integritas ketersediaan aset | Otomatis | `scripts/smoke-test.js` |
| TC-05 | Peminjaman / Seed | Semua status peminjaman terwakili | Otomatis | `scripts/smoke-test.js` |
| TC-06 | Peminjaman | Siklus diajukan → disetujui → dipinjam → dikembalikan | Otomatis | `scripts/smoke-test.js` |
| TC-07 | Peminjaman | Penolakan hanya berlaku untuk status `diajukan` | Otomatis | `scripts/smoke-test.js` |
| TC-08 | Scan QR | Token valid mengembalikan aset yang benar | Otomatis | `scripts/smoke-test.js` |
| TC-09 | Scan QR | Token tidak dikenal mengembalikan 0 baris | Otomatis | `scripts/smoke-test.js` |
| TC-10 | Kerusakan | Laporan kerusakan berat mengubah kondisi aset | Otomatis | `scripts/smoke-test.js` |
| TC-11 | Kerusakan | Penyelesaian kerusakan mengisi tanggal & memulihkan aset | Otomatis | `scripts/smoke-test.js` |
| TC-12a | Pemeliharaan | Semua kombinasi tipe × status terwakili di seed | Otomatis | `scripts/smoke-test.js` |
| TC-12b | Pemeliharaan | Pemeliharaan selesai mengisi `completed_date` | Otomatis | `scripts/smoke-test.js` |
| TC-13 | Aset | Aset dengan riwayat tidak boleh dihapus (guard query) | Otomatis | `scripts/smoke-test.js` |
| TC-14 | User / Scoping | Kepala lab & laboran hanya melihat aset di labnya | Otomatis | `scripts/smoke-test.js` |
| TC-15 | Middleware | `/audit-logs` dan `/api/assets` dilindungi | Otomatis | `scripts/smoke-test.js` |

---

## 4. Detail Test Case Otomatis

### TC-01 — Kolom `users.location_id`
- **Prasyarat**: Skema sudah dijalankan.
- **Langkah**: Query `information_schema.columns` untuk tabel `users`, kolom `location_id`.
- **Hasil yang diharapkan**: Tepat 1 baris ditemukan.
- **Tujuan**: Memastikan fitur scoping lab memiliki kolom pendukung.

### TC-02 — `rejectLoan` parameter
- **Prasyarat**: Ada user admin dan minimal satu loan `diajukan`.
- **Langkah**: Jalankan `UPDATE loans SET status='ditolak', approved_by=$1, updated_at=NOW() WHERE id=$2 AND status='diajukan'` dengan parameter `[adminId, loanId]`.
- **Hasil yang diharapkan**: `rowCount = 1`, status menjadi `ditolak`, `approved_by` terisi.
- **Tujuan**: Memverifikasi perbaikan bug B1 (jumlah parameter tidak cocok).

### TC-03 — Insert audit log
- **Prasyarat**: Tabel `audit_logs` ada.
- **Langkah**: Insert satu entri dengan seluruh kolom yang dipakai `lib/audit.js`.
- **Hasil yang diharapkan**: Insert berhasil dan mengembalikan `id`.
- **Tujuan**: Memastikan perbaikan bug B2 (audit log benar-benar dapat ditulis).

### TC-04 — Integritas ketersediaan aset
- **Prasyarat**: Data aset & loan tersedia.
- **Langkah**: Cari aset yang `is_available = TRUE` tetapi kondisi `rusak_berat/hilang/dihapuskan`, atau `is_available = FALSE` tanpa loan aktif.
- **Hasil yang diharapkan**: 0 baris (tidak ada anomali).
- **Tujuan**: Memastikan sinkronisasi ketersediaan aset konsisten.

### TC-05 — Semua status peminjaman terwakili
- **Prasyarat**: Database sudah di-seed.
- **Langkah**: Ambil `DISTINCT status` dari `loans`.
- **Hasil yang diharapkan**: Memuat `diajukan`, `disetujui`, `ditolak`, `dibatalkan`, `dipinjam`, `dikembalikan`.
- **Tujuan**: Memastikan seed demo mencakup seluruh status.

### TC-06 — Siklus peminjaman
- **Prasyarat**: Ada user `peminjam` aktif dan aset tersedia tanpa loan aktif.
- **Langkah**:
  1. Insert loan status `diajukan`.
  2. Update ke `disetujui`, set aset `is_available = FALSE`.
  3. Update ke `dipinjam`.
  4. Update ke `dikembalikan` + `actual_return_date = CURRENT_DATE`, set aset kembali tersedia.
- **Hasil yang diharapkan**: Setiap transisi berhasil (`rowCount = 1`), status akhir `dikembalikan`, tanggal kembali aktual terisi.
- **Tujuan**: Memverifikasi alur utama peminjaman dan pengembalian.

### TC-07 — Penolakan hanya untuk status `diajukan`
- **Prasyarat**: Ada loan berstatus `disetujui`.
- **Langkah**: Jalankan query penolakan dengan klausa `AND status='diajukan'`.
- **Hasil yang diharapkan**: `rowCount = 0` (tidak ada baris yang berubah).
- **Tujuan**: Memastikan loan yang sudah disetujui tidak bisa ditolak.

### TC-08 — Scan QR token valid
- **Prasyarat**: Ada aset dengan `qr_token`.
- **Langkah**: Query aset berdasarkan `qr_token` aset contoh.
- **Hasil yang diharapkan**: 1 baris dengan `id` dan `asset_code` yang sama.
- **Tujuan**: Memverifikasi lookup QR pada API scan.

### TC-09 — Scan QR token tidak dikenal
- **Prasyarat**: Tidak ada.
- **Langkah**: Query aset dengan `qr_token = 'QR-TIDAK-ADA-999'`.
- **Hasil yang diharapkan**: 0 baris.
- **Tujuan**: Memverifikasi perilaku 404/not found.

### TC-10 — Laporan kerusakan berat
- **Prasyarat**: Ada aset dan user non-admin.
- **Langkah**: Insert damage severity `berat`, lalu update aset menjadi `rusak_berat` dan tidak tersedia.
- **Hasil yang diharapkan**: Damage tercatat `is_resolved = false`; aset `condition = rusak_berat`, `is_available = false`.
- **Tujuan**: Memverifikasi pencatatan kerusakan memengaruhi kondisi aset.

### TC-11 — Penyelesaian kerusakan
- **Prasyarat**: Ada aset dan user non-admin.
- **Langkah**: Insert damage, lalu set `is_resolved = TRUE`, `resolved_date = CURRENT_DATE`, biaya perbaikan, dan pulihkan kondisi aset.
- **Hasil yang diharapkan**: `is_resolved = true`, `resolved_date` terisi, aset kembali `baik`.
- **Tujuan**: Memverifikasi alur penyelesaian kerusakan.

### TC-12a — Kombinasi tipe × status pemeliharaan
- **Prasyarat**: Database sudah di-seed.
- **Langkah**: Ambil `DISTINCT type, status` dari `maintenances`.
- **Hasil yang diharapkan**: Memuat 8 kombinasi: `preventive/corrective` × `dijadwalkan/dalam_proses/selesai/dibatalkan`.
- **Tujuan**: Memastikan seluruh status pemeliharaan terwakili.

### TC-12b — Pemeliharaan selesai
- **Prasyarat**: Ada aset.
- **Langkah**: Insert maintenance `dijadwalkan`, lalu update ke `selesai` dengan `completed_date`.
- **Hasil yang diharapkan**: Status `selesai`, `completed_date` terisi.
- **Tujuan**: Memverifikasi aturan pengisian tanggal selesai.

### TC-13 — Proteksi hapus aset
- **Prasyarat**: Ada aset dengan riwayat loan/damage/maintenance.
- **Langkah**: Jalankan guard query yang dipakai `deleteAsset`.
- **Hasil yang diharapkan**: `hasHistory = true` sehingga aset diblokir dari penghapusan.
- **Tujuan**: Memverifikasi integritas riwayat aset.

### TC-14 — Scoping lokasi lab
- **Prasyarat**: Ada kepala lab / laboran dengan `location_id`.
- **Langkah**: Untuk setiap user, ambil aset pada `location_id` miliknya dan pastikan tidak ada aset lokasi lain.
- **Hasil yang diharapkan**: Semua aset yang terambil berada pada lokasi user tersebut.
- **Tujuan**: Memverifikasi isolasi data per lab.

### TC-15 — Proteksi route middleware
- **Prasyarat**: File `middleware.js` ada.
- **Langkah**: Baca `middleware.js` dan cek daftar `matcher`.
- **Hasil yang diharapkan**: Memuat `/audit-logs/:path*` dan `/api/assets/:path*`.
- **Tujuan**: Memverifikasi perbaikan bug B3.

---

## 5. Pemetaan Fitur Utama → Test Case

| No | Fitur Utama | Test Case Terkait |
|----|-------------|-------------------|
| 1 | Registrasi aset | TC-01, TC-04, TC-13 |
| 2 | Klasifikasi & pengelompokan | TC-01, TC-13 |
| 3 | Pencatatan lokasi aset | TC-14 |
| 4 | Peminjaman & pengembalian | TC-02, TC-05, TC-06, TC-07 |
| 5 | QR Code identifikasi aset | TC-08, TC-09 |
| 6 | Pencatatan kerusakan | TC-10, TC-11 |
| 7 | Jadwal pemeliharaan | TC-12a, TC-12b |
| 8 | Laporan kondisi & penyusutan | TC-04, TC-05 |

---

## 6. Skenario Uji Manual (UI) — Rekomendasi

Test case berikut disarankan dijalankan manual saat demo karena melibatkan sesi login,
render UI, dan hak akses. Belum dieksekusi pada laporan ini.

| ID | Skenario | Hasil yang Diharapkan |
|----|----------|------------------------|
| M-01 | Login admin, buka dashboard | Statistik global tampil |
| M-02 | Login kepala lab, buka dashboard | Hanya data lab-nya tampil |
| M-03 | Login peminjam, ajukan pinjam via Scan QR | Pengajuan tersimpan |
| M-04 | Login laboran, serahkan & terima aset | Status berubah sesuai alur |
| M-05 | Admin membuka Audit Log | Entri aksi terbaru muncul |
| M-06 | Buka `/audit-logs` tanpa login | Dialihkan ke halaman login |
| M-07 | Scan QR via kamera / input manual | Detail aset tampil |
| M-08 | Hapus aset tanpa riwayat | Aset terhapus |
| M-09 | Hapus aset dengan riwayat | Muncul pesan penolakan |
| M-10 | Export laporan CSV | File CSV terunduh |

---

## 7. Cara Menjalankan Test

```bash
# 1. Siapkan database
npm run db:init
npm run db:seed

# 2. Jalankan test
npm test
```

Output yang diharapkan: seluruh test case bernilai lulus (pass).

---

*Dokumen ini menjadi dasar penyusunan Test Report (`docs/test-report.md`).*
